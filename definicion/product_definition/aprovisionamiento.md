# Aprovisionamiento · servidor, dominios y recursos

> 11/12/2026 · Cómo se levanta el **ambiente de QA y demo** de Nok Nok (backend, base de datos, clientes simulados) en el **servidor Linux de la intranet** que pone Alberto. Épica **E0 · Infraestructura** del [plan de trabajo](plan_de_trabajo/README.md). Este documento dice **qué** y **cómo**; el avance va en Asana.

## 1. Panorama
- **Servidor Debian de la intranet** (2 CPU, 8 GB RAM) = el ambiente de QA y demo. Producción queda fuera de este alcance. El servidor Windows (mismas características) **no se usa** por ahora; queda de reserva.
- **Quién hace qué:** Alberto hace lo que requiere `sudo` (una sola vez, §11); el resto (instalar, desplegar, configurar) lo hace Claude por SSH con un usuario sin `sudo`.
- **Hacia internet solo salen los sitios con dominio** (§2). La base de datos, el panel de control, SSH y GitLab se quedan en la intranet.
- Todo corre en **contenedores** (Docker + Compose): el servidor queda limpio y cada pieza se reinicia o actualiza sola.

```
 Internet                                   Intranet (servidor Linux)
 ─────────                                  ───────────────────────────────────────────────
 navegador / celular                        cloudflared (túnel, solo conexión de salida)
   │ https://fido2bank.marindevsolutions.com   │
   │ https://fidoshop.…   https://fidosalud.…  ├─► demo-a  (backend + web A)   ─┐
   │ https://noknok-api.marindevsolutions.com  ├─► demo-b  (backend B)         ├─► postgres (no se publica)
   ▼                                           ├─► demo-c  (backend + web C)   │
 Cloudflare (DNS + TLS) ═══ túnel ═══════════► └─► noknok-api (/v1, JWKS, WS) ─┘
                                            Solo intranet: panel (scripts), SSH, GitLab 172.21.151.12
```

## 2. Qué se publica
| Dominio | Servicio | Por qué tiene que ser público |
|---|---|---|
| `noknok-api.marindevsolutions.com` | API Nok Nok `/v1`, JWKS, socket `/v1/events` (fase 2) | Lo llaman los navegadores y los celulares desde cualquier red (datos móviles) |
| `fido2bank.marindevsolutions.com` | Cliente A: web + backend demo + `assetlinks.json` / `apple-app-site-association` | Es el `rpId` de A; Google y Apple descargan los archivos de asociación |
| `fidoshop.marindevsolutions.com` | Cliente B: backend demo + archivos de asociación (sin web) | Es el `rpId` de B; su app lo llama |
| `fidosalud.marindevsolutions.com` | Cliente C: web + backend demo | Es el `rpId` de C |

**No se publican:** PostgreSQL, el panel de control (fase 1: scripts por SSH), SSH, GitLab, el registro de paquetes.

**Regla de dominios:** cada `rpId` es **su subdominio**; nunca `marindevsolutions.com` (DEC-36). HTTPS obligatorio: WebAuthn no funciona sin él (salvo `localhost`).

## 3. Cómo sale a internet
La salida ya es por **Cloudflare**. Se usa **Cloudflare Tunnel**: `cloudflared` abre una conexión **de salida** hacia Cloudflare y Cloudflare entrega el tráfico de cada dominio por el túnel. **No se abre ningún puerto** de la intranet, el TLS es automático y soporta WebSocket.

- `cloudflared` corre **como contenedor** dentro del Compose, con el **token del túnel**: no requiere `sudo`.
- Alberto crea el túnel en el panel de Cloudflare (Zero Trust → Networks → Tunnels), entrega el token y agrega los 4 *public hostnames* apuntando a los servicios internos (`http://noknok-api:8080`, `http://demo-a:3000`, `http://demo-b:3000`, `http://demo-c:3000`).
- El servidor necesita **salida a internet** para descargar imágenes, enviar push (Firebase / APNs, fase 2) y consultar el MDS de FIDO (opcional).

## 4. Servidor
| Tema | Valor |
|---|---|
| Sistema | **Debian** (versión por confirmar: 12 *bookworm* o 13 *trixie*) |
| Tamaño | **2 CPU · 8 GB RAM** (disco por confirmar; mínimo 60 GB libres) |
| Acceso | SSH solo con llave. Usuario de despliegue **`noknok`** sin `sudo`, en el grupo `docker`. Llave de la Mac de Alberto para Claude: `~/.ssh/noknok_debian` |
| Firewall | Con el túnel no se abre ningún puerto de entrada; SSH solo desde la intranet |
| Actualizaciones | `unattended-upgrades` para parches de seguridad |
| Hora | NTP activo (`systemd-timesyncd`): los JWT vencen en minutos y dependen del reloj |
| Contenedores | Docker Engine + plugin Compose (repositorio oficial de Docker) |

**Capacidad con 2 CPU y 8 GB:** alcanza para QA y demo si se cuida:
- Memoria estimada en uso: PostgreSQL ~0.5 GB · `noknok-api` ~0.3 GB · 3 backends demo ~0.5 GB · `cloudflared` ~0.05 GB → **~1.5 GB**, con margen.
- Lo pesado son las **compilaciones** (.NET y Angular): el runner corre **un trabajo a la vez** y cada contenedor lleva límite de memoria. Si se queda corto, las imágenes se compilan fuera (en la Mac o en otro runner) y el servidor solo las descarga.
- Swap de 2 GB como respaldo.

**Nota:** estar en el grupo `docker` equivale en la práctica a tener permisos de administrador sobre los contenedores. Es lo usual en un servidor de QA; si se prefiere más aislamiento, Docker sin root (*rootless*), que también instala Alberto.

## 5. Servicios (Docker Compose)
| Servicio | Imagen / origen | Puerto interno | Notas |
|---|---|---|---|
| `postgres` | PostgreSQL 16 | 5432 (no publicado) | Volumen persistente |
| `noknok-api` | Build de `Web/nok-nok` (proyecto `/v1`, .NET 8) | 8080 | Llave de firma montada como secreto (§7) |
| `demo-a` · `demo-b` · `demo-c` | **Una sola imagen** de `Web/app_clientes_demo_web` con configuración distinta | 3000 | Cada uno con su `clientId`, su llave privada, su dominio y su web (A y C) |
| `cloudflared` | Imagen oficial de Cloudflare | — | Enruta cada dominio a su servicio |
| (fase 2) socket | Dentro de `noknok-api` o servicio aparte (lo decide Eduardo) | — | Ruta `/v1/events` en el mismo dominio del API |

## 6. Base de datos
- **Una instancia de PostgreSQL**, dos bases:
  - `noknok`: la del backend nuevo, con usuario dedicado sin superusuario (DEC-10).
  - `clientes_demo`: un esquema por cliente simulado (`a`, `b`, `c`), con su login tradicional y sus sesiones.
- **Migraciones versionadas** en cada repo; se aplican al desplegar.
- **Respaldo:** `pg_dump` diario, 7 días de historial, copia fuera del servidor (por ejemplo, a una carpeta compartida de la intranet).
- No se publica a internet; para revisarla, túnel SSH desde la intranet.

## 7. Secretos y llaves
| Secreto | Dónde vive | Rotación |
|---|---|---|
| Llave de firma de Nok Nok (ES256, `kid`) | Archivo en el servidor con permisos `600`, montado como secreto de Docker en `noknok-api` | Llave nueva con otro `kid`; la anterior se publica 7 días más en el JWKS |
| Llaves privadas de los clientes A, B y C | Una por backend demo, mismo mecanismo; la pública se registra en el panel (script) | Igual, con `kid` |
| Contraseñas de la base | Archivo `.env` fuera de git, permisos `600` | Al cambiar de persona en el equipo |
| Credenciales de Firebase / APNs (fase 2) | Archivo de secreto; la base solo guarda la referencia | Según Google / Apple |

Nada de esto va en git. La bóveda (HU-C4) queda para después.

## 8. Despliegue y paquetes
- **GitLab Runner en el servidor** (registrado en `172.21.151.12`): al hacer merge a `main`, construye la imagen, la sube al registro de GitLab y hace `docker compose pull && up -d` del servicio. Al inicio puede ser un script manual.
- **Paquetes de los SDK** (los clientes simulados los consumen como un cliente real, DEC-36):
  - SDK web → registro npm de GitLab.
  - SDK Android → registro Maven de GitLab.
  - SDK iOS → Swift Package por *tag* de git.
- Las apps de los clientes y la app authenticator se distribuyen por **prueba interna** de Google Play y **TestFlight**.

## 9. Archivos de asociación de las apps (fase 2 y passkeys en app)
| Archivo | Lo sirve | Necesita |
|---|---|---|
| `/.well-known/assetlinks.json` | `demo-a` y `demo-b` | Paquete y **SHA-256 del certificado de firma** de cada app (debug y release) |
| `/.well-known/apple-app-site-association` | `demo-a` y `demo-b` | `TeamID.bundle` de cada app, en `webcredentials` |

Google y Apple cachean estos archivos (horas): publicarlos **antes** de probar passkeys en las apps.

## 10. Cuentas y recursos externos
| Recurso | Para qué | Fase | Quién |
|---|---|---|---|
| Dominio `marindevsolutions.com` + Cloudflare (DNS y túnel) | Publicar los 4 sitios | 1 | Alberto |
| GitLab `172.21.151.12` (repos, registro de imágenes y paquetes, runner) | Código, CI y paquetes | 1 | Alberto |
| Llaves físicas FIDO2 ([`llaves_fido2_compra.md`](llaves_fido2_compra.md)) | Probar F1/C1 con llave | 1 | Orden de compra |
| Celulares de prueba: Android con NFC (Android 9+) e iPhone (iOS 16+) | Apps, NFC, push | 1–2 | Equipo |
| Proyecto Firebase **"Nok Nok"** (app authenticator) | Push de la app authenticator | 2 | Alberto |
| Proyecto Firebase **"Clientes demo"** (apps A y B) | Push por el canal del cliente | 2 | Alberto |
| Apple Developer (IQSEC): llave APNs, App Attest, TestFlight | iOS | 2 | Luis / Alberto. **El certificado Distribution vence el 18-dic-2026** |
| Google Play Console (IQSEC): prueba interna (la atestación es Android Key Attestation, sin consola) | Android | 2 | Alberto |

## 11. Orden de aprovisionamiento

### Lo que hace Alberto con `sudo` (una sola vez)
```bash
# 1. Paquetes base, hora y parches automáticos
sudo apt-get update
sudo apt-get install -y ca-certificates curl git systemd-timesyncd unattended-upgrades
sudo timedatectl set-ntp true

# 2. Docker Engine + Compose (repositorio oficial)
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/debian $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# 3. Usuario de despliegue sin sudo, en el grupo docker, con la llave de la Mac
sudo adduser --disabled-password --gecos "" noknok
sudo usermod -aG docker noknok
sudo install -d -m 700 -o noknok -g noknok /home/noknok/.ssh
echo "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIGIP6xsVoqbB+Bb/pUCEAS2QWxZLJbKu073JdAB5CUkT claude-noknok@MacBook-Pro-de-Alberto-Marin" | sudo tee /home/noknok/.ssh/authorized_keys > /dev/null
sudo chown noknok:noknok /home/noknok/.ssh/authorized_keys
sudo chmod 600 /home/noknok/.ssh/authorized_keys

# 4. Swap de 2 GB (si no hay)
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```
Además, en Cloudflare: crear el túnel, entregar su **token** y agregar los 4 *public hostnames* (§3).

### Lo que hace Claude por SSH (usuario `noknok`)
Los archivos del despliegue de H0 ya están listos en [`../infra/qa/`](../infra/qa/README.md) (Compose, inicialización y respaldo de PostgreSQL, servicios "hola").
1. Comprobar Docker, la hora y el espacio en disco.
2. Estructura en `/home/noknok/noknok/`: `compose.yml`, `.env` y `secrets/` (permisos `600`).
3. Levantar `cloudflared` con el token y un servicio "hola" por dominio; comprobar HTTPS desde fuera de la intranet.
4. Levantar PostgreSQL con las bases `noknok` y `clientes_demo`, usuarios dedicados y respaldo diario con `pg_dump` (contenedor programado, sin `cron` del sistema).
5. Generar la llave de firma de Nok Nok y las de los clientes A, B y C (§7).
6. Registrar el GitLab Runner como contenedor (un trabajo a la vez) y el primer despliegue automático (§8).
7. Activar los registros de paquetes en GitLab (npm y Maven).
8. Fase 2: secretos de Firebase / APNs y archivos de asociación (§9, §10).

**Sale cuando** (hito H0): los 4 dominios responden por HTTPS desde fuera de la intranet con un servicio desplegado por el runner, y PostgreSQL tiene respaldo.

## 12. Preguntas abiertas
1. IP o nombre del servidor Debian en la intranet, y versión de Debian.
2. Espacio libre en disco.
3. ¿`marindevsolutions.com` ya está en Cloudflare y el túnel ya existe (¿se reutiliza o se crea uno nuevo para Nok Nok?)?
4. ¿Esta Mac llega al servidor por SSH directo en la intranet, o por VPN / Cloudflare Access?

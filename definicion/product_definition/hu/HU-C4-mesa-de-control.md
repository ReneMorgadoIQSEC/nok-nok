# HU-C4 · Panel de control (administración de clientes)

| Versión | Fecha | Hito | Épicas | Sustituye |
|---|---|---|---|---|
| 3.1 | 11/12/2026 | Fase 1: mínima (scripts) · panel después | E2 (Eduardo) · E1 | v2.1 (panel de control) |

> **v3.0 (web primero, DEC-18):** en la fase 1 el cliente registra su **llave pública** para firmar el `userToken` (DEC-19) en lugar de un secreto S2S, y su `rpId` es su propio dominio (DEC-22). Los campos del celular (apps, prueba de vida, OTP, push, vigencias de QR/push) pasan a la fase 2.

> **v3.1 (DEC-30):** se llama **panel de control** y es **simple**: no habrá revisores, así que no hay doble aprobación, roles ni borradores. La protección está en el acceso (red privada + llave FIDO2), las validaciones automáticas y el historial de cambios.

Arquitectura y bóveda: [`../mesa_de_control.md`](../mesa_de_control.md) (los controles de roles y doble aprobación de ese documento ya no aplican).

## Historias
- **Operador de Nok Nok (IQSEC):** Como operador, quiero dar de alta un cliente y configurar su dominio, orígenes, llaves, apps y opciones, para habilitarlo sin publicar ni redesplegar el API.
- **Operador de Nok Nok (IQSEC):** Como operador, quiero ver el historial de cambios de cada cliente (quién, qué, cuándo) y poder regresar al valor anterior, para corregir un error rápido.

## Decisiones que aplican
DEC-01 RP A/B · DEC-03 prueba de vida · DEC-04 canal de push · DEC-05 vigencias · DEC-11 OTP en `mesa_configuracion` (no se administra aquí).

## Qué se configura por cliente
| Campo | Valores | Validación automática | Usa |
|---|---|---|---|
| **Fase 1 · Web** | | | |
| Nombre, estado | texto · `ACTIVE`/`SUSPENDED` | — | Todas |
| `clientId` | generado; es público (va en el SDK web) | Generado por el sistema | Todas |
| Llaves públicas del cliente | JWK EC P-256 con `kid`; varias activas para rotar | JWK válido EC P-256; `kid` único | F1, C3 (`userToken`) |
| `rpId` | dominio del cliente (modo A, DEC-22) | Dominio verificado (DNS TXT) | F1, C1 |
| Orígenes web | `https://…` sin comodines, dentro del `rpId` | `https`, sin comodines, dentro del `rpId` | F1, C1, C3, CORS |
| Métodos permitidos | passkey · llave física | — | F1, C1 |
| `attestation_required` + AAGUID permitidos | sí/no · lista | AAGUID con formato UUID | F1 (llaves) |
| Límite de credenciales por usuario | 1–20 (base 10) | Rango 1–20 | F1 |
| **Fase 2 · Celular** | | | |
| Nombre y logo para la app authenticator | texto · imagen | Imagen PNG/SVG, tamaño máximo | HU-M2 |
| Apps Android / iOS del cliente | paquete + SHA-256 · TeamID.bundle | Formato de SHA-256 y TeamID.bundle | SDK móvil (F1/C1 en app, M1), `.well-known` |
| `push_channel` del SDK | credencial Firebase/APNs del cliente (referencia en bóveda) | Referencia existente en la bóveda | F4 (app del cliente) |
| `qr_ttl`, `link_ttl` | 30–180 s | Rango 30–180 s | F3, M1 |
| `push_ttl` | 60–180 s (DEC-05) | Rango 60–180 s | F4 |
| `device_attestation_required` | sí/no (solo SDK; en la app authenticator siempre sí) | — | M1 |
| `mobile_mode` | `AUTHENTICATOR` (cliente sin app) · `SDK` (cliente con app) · ninguno | Uno de los valores | M1, F3, F4 |

## Alcance por etapa
### Fase 1 · Mínima (sin pantalla)
- Tablas `client`, `client_key` (llaves públicas), `client_origin`, `client_config`, `audit_log` (E1 + E2); `client_app` en la fase 2.
- **Scripts** de alta y cambio versionados en git; los aplica el operador.
- Validaciones en la base (checks): `https`, sin comodines, formatos de JWK, SHA-256 y TeamID.bundle, rangos.
- Cada cambio escribe `audit_log` (quién, qué, antes/después) y avisa al API por `pg_notify` para refrescar caché y `.well-known`.

### Después · Panel web
| Área | Criterio |
|---|---|
| Acceso | No expuesto a internet (red privada / VPN); entrada con **llave FIDO2** (el propio Nok Nok); sesiones cortas. Todos los operadores tienen los mismos permisos |
| Dominio | Un `rpId` u origen se activa solo cuando el sistema **verifica la propiedad** (registro DNS TXT); es automático, sin revisor |
| Historial | `audit_log` de solo agregar; cada cambio se puede regresar al valor anterior |
| Secretos | Credenciales Firebase/APNs del cliente en bóveda; el panel solo guarda referencias |

## Criterios de aceptación
1. Un cliente nuevo queda operativo aplicando un script, sin redesplegar el API.
2. Un cambio inválido (origen `http`, comodín, JWK o hash mal formado) es rechazado por la base.
3. Cada cambio queda en `audit_log` y el API lo toma en menos de 1 min.
4. (Panel) Un `rpId` u origen sin dominio verificado no se activa.
5. (Panel) El panel no responde desde internet abierto y solo se entra con llave FIDO2.

## Fuera de alcance
Configuración del OTP (sigue en `mesa_configuracion`/Fielnet, DEC-11) · portal de autoservicio (H5).

## Preguntas abiertas
1. ¿Infraestructura para el acceso privado (VPN existente, Entra ID, Cloudflare)?
2. ¿Bóveda: Azure Key Vault (ya hubo Azure) o HashiCorp Vault on-premise?

## Preguntas cerradas (11/12/2026)
- ¿Quién aprueba los cambios sensibles? Nadie: no habrá revisores; sin doble aprobación ni roles (DEC-30).

## Estado del prototipo
Configuración global en `appsettings` (`PassKey:Domain/Origins`, `Socket:AllowedOrigins`); `.well-known` fijos en IIS; llaves del QR en el almacén de Windows; no hay consola.

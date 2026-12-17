# Ambiente QA de Nok Nok · despliegue H0

> 11/12/2026 · Archivos para el servidor Debian de la intranet (usuario `noknok`, ruta `/home/noknok/noknok/`). Diseño y razones en [`../../product_definition/aprovisionamiento.md`](../../product_definition/aprovisionamiento.md).
> **Estado:** listo para desplegar; falta el acceso SSH y el token del túnel.

## Qué levanta
| Servicio | Qué es | Puerto interno | Dominio (Cloudflare → servicio) |
|---|---|---|---|
| `cloudflared` | Túnel de salida hacia Cloudflare | — | — |
| `postgres` | PostgreSQL 16; bases `noknok` y `clientes_demo` (esquemas `a`, `b`, `c`) | 5432, sin publicar | — |
| `pg-backup` | `pg_dump` diario, guarda 7 días en `./backups` | — | — |
| `noknok-api` | "Hola" (se reemplaza por el API `/v1` en H1) | 8080 | `noknok-api.marindevsolutions.com` → `http://noknok-api:8080` |
| `demo-a` | "Hola" Fido2Bank (se reemplaza por el backend demo en H1) | 3000 | `fido2bank.marindevsolutions.com` → `http://demo-a:3000` |
| `demo-b` | "Hola" FidoShop | 3000 | `fidoshop.marindevsolutions.com` → `http://demo-b:3000` |
| `demo-c` | "Hola" FidoSalud | 3000 | `fidosalud.marindevsolutions.com` → `http://demo-c:3000` |

Los "hola" escuchan en los **mismos puertos** que los servicios reales: los *public hostnames* de Cloudflare se configuran una sola vez.

Redes: `publica` (cloudflared ↔ servicios) y `datos` (servicios ↔ PostgreSQL, **interna**, sin salida). PostgreSQL no publica puertos.

## Desplegar
```bash
# Desde la Mac
scp -i ~/.ssh/noknok_debian -r infra/qa/ noknok@<servidor>:/home/noknok/noknok

# En el servidor
cd ~/noknok
cp .env.example .env && chmod 600 .env
# Llenar .env: token del túnel y contraseñas (solo letras y números, 32 caracteres):
#   openssl rand -hex 16
docker compose up -d
docker compose ps
docker compose logs -f cloudflared
```

## Comprobar
- Desde fuera de la intranet (celular con datos móviles): los 4 dominios muestran su página "hola" por HTTPS.
- `https://<dominio>/salud` responde `{"ok":true}`.
- `docker compose logs pg-backup` muestra "respaldo ok" de las dos bases.

## Notas
- `01-init.sh` solo corre la **primera vez** que se crea el volumen `pgdata`.
- Las versiones de las imágenes están fijas; se actualizan a propósito, no solas.
- `secrets/` guardará la llave de firma de Nok Nok y las de los clientes (H1); `.env`, `secrets/` y `backups/` no van a git.

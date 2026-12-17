# Web de prueba · Nok Nok v1

Servidor Python (aiohttp) que hace de **sitio del cliente y de su backend** para probar los SDK contra el API v1 de QA. Basado en `noknok/loginQR/web` (prototipo), adaptado al contrato `../../nok-nok-api/openapi_v1_20261215.yaml`.

| Hace | Cómo |
|---|---|
| Firma el `userToken` (ES256, 4 min, un uso) | Con la llave privada del cliente en `secrets/client_key.pem` |
| Da el `userToken` a la app demo (modo B) | `POST /api/token {email}`, como el backend del banco |
| Pide el login con el celular (HU-F3 QR / F4 push) | `POST /v1/login/device` con `Origin` del cliente; pinta el QR o el número |
| QR de vínculo (HU-M1 modo A) | `POST /v1/devices/link` (solo clientes `AUTHENTICATOR`) |
| Lista, quita métodos y baja (HU-C3) | `/v1/credentials`, `/v1/user` con `userToken` |
| Muestra el socket | Se conecta a `/v1/events?ticket=` con el `Origin` del cliente y lo reenvía al navegador por SSE |
| Valida el resultado firmado | Firma con el JWKS, `iss`, `aud`, `exp` y que el `nonce` sea el emitido |

## Cómo correrla
```bash
cd noknok/development/web_prueba
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt   # solo la primera vez
.venv/bin/python app.py                                              # http://127.0.0.1:8080
```
Para el celular por USB: `adb reverse tcp:8080 tcp:8080` y en la demo la web queda en `http://localhost:8080`.

## Configuración (variables de entorno, opcionales)
| Variable | Valor por defecto |
|---|---|
| `NOKNOK_API` | `http://18.119.255.163:9020` |
| `NOKNOK_CLIENT_ID` | `b1d940cb-757d-4deb-8b13-9eacee3c41e2` (QA-POSTMAN, modo B, sin atestación) |
| `NOKNOK_ORIGIN` | `https://testf2b.marindevsolutions.com` (desde el 15/12; antes `https://web.qa-postman.noknok.mx`) |
| `NOKNOK_KID` | `k1` |
| `NOKNOK_CLIENT_KEY` | `secrets/client_key.pem` (EC P-256 PKCS#8; la entrega Eduardo, **no se comparte**) |
| `HOST` / `PUERTO` | `0.0.0.0` / `8080` |

Sin la llave funcionan el login con el celular (QR/push) y el socket; lo que lleva `userToken` responde `SIN-LLAVE`.

## Sacarla a internet (túnel de Cloudflare)
La web firma `userToken` con la llave del cliente, así que **por el túnel pide contraseña** (Basic Auth, cualquier usuario). Lo que entra desde la Mac (`localhost` o el celular por `adb reverse`) no la pide.

| Pieza | Valor |
|---|---|
| Contraseña | `secrets/web_password` (o la variable `NOKNOK_WEB_PASSWORD`). Sin contraseña, todo lo que llega por el túnel responde 401 |
| Túnel | `cloudflared` como servicio (`sudo cloudflared service install <token>`), administrado desde el panel de Cloudflare |
| Hostname público | **`testf2b.marindevsolutions.com`** (publicado el 15/12/2026). En el panel: Zero Trust → Networks → Tunnels → el túnel → *Public hostname* → `<subdominio>.marindevsolutions.com` → Service `HTTP` · `localhost:8080` |
| App demo | URL de la web = el dominio público (`https://…`) y "Clave de la web" = la contraseña |

El túnel se reconoce por el encabezado `Cf-Connecting-Ip`; el log de la web anota cada acceso negado.

## `assetlinks.json` (passkeys en Android)
`https://testf2b.marindevsolutions.com/.well-known/assetlinks.json` es **público** (sin contraseña: Android y Google lo descargan sin credenciales). Autoriza a `mx.com.iqsec.testfido2bank` (SHA-256 de debug `A2:2D:…:59:30`) a usar passkeys de este dominio. Google lo verificó el 15/12/2026 (`assetlinks:check` → `"linked": true`). Se edita en `ASSET_LINKS` de `app.py`.

Para que el servidor acepte las passkeys, el cliente de pruebas en Nok Nok debe tener `rpId` = `testf2b.marindevsolutions.com`, origen web `https://testf2b.marindevsolutions.com` y origen Android `android:apk-key-hash:oi2nTyuIgDIjH9HGHuGh-30EcNUlsaeRKAtRjN0gWTA` (lo configura Eduardo).

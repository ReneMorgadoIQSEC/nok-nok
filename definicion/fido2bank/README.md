# Fido2Bank (web de Nok Nok) · contexto

Repo: `~/Documents/GitHub/Web/fido2bank` (rama `main`, 1 commit "Initial commit" con solo `README.md`; **la carpeta `Fido2Bank/` aún no está en git**). Revisado el 09/12/2026.

## Qué es
Monorepo Node 22.21.1 con dos apps:

| App | Tecnología | Qué hace |
|---|---|---|
| `apps/api` | **NestJS 11** | **BFF / proxy** hacia el API .NET (`UTILITIES_API_URL` = `https://investigacion.iqsec.com.mx:8013`). Expone `/api/*` y en producción sirve el build de Angular |
| `apps/web` | **Angular 21** (standalone, signals, SCSS) | La web de Nok Nok: registro, login (contraseña, passkey y **QR desde el celular**), prueba de vida y home tipo banca |

Despliegue: QA en **Railway** (`Dockerfile`, `railway.toml`; `https://nok-nok.up.railway.app`, TLS lo termina Railway). Local: `npm run dev` → **https://localhost:3443** (Nest con certificados de `certs/` + proxy al dev server de Angular). Producción tentativa: IIS.

## API Nest (BFF) → API .NET
| Endpoint Nest | Llama a (.NET :8013) |
|---|---|
| `GET /api/auth/identity?email=` | `GET /UserRegistration/GetIdentityIdByEmail/{email}` |
| `POST /api/auth/passkey/options` | `POST /Challenge/OptionsPassKeyLogin` (+ `origin`) |
| `POST /api/auth/passkey` | `POST /Authentication/ValidatePassKey` (reenvía header `Origin`) |
| `GET/POST /api/auth/credentials` | `GetCredentials` / `DeleteCredential` |
| `POST /api/auth/login` | `POST /Authentication/LoginWeb` |
| `POST /api/registration/identity` | `POST /UserRegistration/CreateIndentityWeb` |
| `POST /api/registration/user` | `POST /UserRegistration/RegisterWeb` |
| `POST /api/registration/passkey/options` | `POST /Challenge/OptionsPassKey` (+ `origin`) |
| `POST /api/registration/passkey` | `POST /Authentication/RegisterPassKey` |
| `POST /api/utilities/...` | `SendCodeEmail`, `VerifyCodeEmail`, **`/DeviceLink/LinkQr`** (`get-phone-qr-code`) |
| `POST /api/facial/...` | Comparación facial (`FACIAL_API_URL` :8005 + `FACIAL_API_KEY`) |

Cada servicio tiene su propio cliente `http/https` con timeouts y traduce errores a `BadGateway`/`ServiceUnavailable`.

## Flujos de la web
- **Registro:** start (datos) → código por correo → passkey (WebAuthn del navegador) → prueba de vida (ONNX YuNet en el navegador + comparación facial).
- **Login:** correo → identityId → contraseña, passkey o **"Iniciar sesión a través del celular"**.
- **Login por QR (`login-layout.ts`):** `LinkQr` (vía Nest) → muestra `qrImage` → abre el WebSocket **directo** a `wss://investigacion.iqsec.com.mx:8016/ws/device-link` → al recibir `LINKED` guarda la sesión y entra al home. Es el mismo flujo que probamos con la app móvil y la web de Python (`../loginQR/`).
- **Sesión:** `localStorage['nok-nok.session'] = {token, identityId, email}`; `authGuard` solo revisa que exista.

## Clave para passkey en móvil (09/12)
- La web manda **`origin: window.location.origin`** a `OptionsPassKey`/`OptionsPassKeyLogin` y usa **tal cual** el `rp.id` que regresa el servidor.
- El swagger actual del .NET ya tiene `origin` en `CreateChallengeRequest` (antes no).
- Hipótesis: **el .NET calcula el rpId a partir del `origin`**; si no llega, usa `PassKey:Domain` (`localhost`). La app móvil **no manda `origin`** → recibe `localhost` → "RPID hash does not match". **Confirmar al clonar el API**; si es así, la app debe mandar `origin` (iOS: `https://investigacion.iqsec.com.mx`; Android: falta ver cómo lo mapea el backend desde `android:apk-key-hash:…`).
- No se pudo probar: QA volvió a cambiar de BD (la cuenta del 02/12 ya no existe).

## Hallazgos de seguridad (para la reestructura)
| Riesgo | Detalle |
|---|---|
| Alto | **Login por QR = sesión solo del lado del cliente.** Al recibir `LINKED`, la web guarda `token = deviceId` en `localStorage` y entra; ningún servidor emite ni valida una sesión. Cualquiera puede escribir esa llave en `localStorage` y el `authGuard` lo deja pasar. Igual que en el móvil: `ConfirmLink` no prueba que el teléfono sea de la cuenta |
| Alto | Sesión en `localStorage` (legible por cualquier script si hay XSS). Mejor cookie `HttpOnly; Secure; SameSite` emitida por el servidor |
| Medio | `certs/localhost-key.pem` (llave privada) dentro del proyecto y `.gitignore` solo excluye `node_modules` y `.env`: al hacer `git add .` se subirían la llave, `apps/api/dist` y `.DS_Store` |
| Medio | `enableCors({ origin: true, credentials: true })`: refleja cualquier origen con credenciales |
| Medio | `docCaptureModelKey` en `environment.ts`: llave en el bundle público del navegador |
| Bajo | Body hasta 20 MB (por las imágenes faciales) en todos los endpoints |

## Preparación para GitLab (09/12/2026)
Remoto: `https://172.21.151.12/alberto-marin/web/fido2bank.git` (rama `main`). Alberto ya había hecho `git add`; se corrigió el índice (sin commit):
- Nuevo **`.gitignore` en la raíz del repo** (node_modules, dist, .angular, coverage, `.env*` salvo `.env.example`, `*.pem`/`*.key`, logs, .DS_Store, IDE).
- Sacados del índice con `git rm --cached` (siguen en disco): `certs/localhost-key.pem` y `localhost.pem`, `apps/api/dist/` (55 archivos), 3 `.DS_Store`.
- Índice final: 180 archivos, sin secretos detectados.
- Quedan por decidir: `docCaptureModelKey` en `environment*.ts`; `public/ort/*.wasm` (13 MB, se podría copiar desde `node_modules/onnxruntime-web` en el build); el proyecto vive en la subcarpeta `Fido2Bank/` (en Railway hay que poner *Root Directory* = `Fido2Bank`); el README enlaza `deploy/iis/`, que no existe.

## Pendiente
- Clonar el API .NET (Alberto) y confirmar cómo usa `origin` para el rpId / `Origins`.
- Plan de trabajo en las 3 capas: web, API y móvil.

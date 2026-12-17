# nok-nok (API .NET de Nok Nok) · contexto

Repo: `~/Documents/GitHub/Web/nok-nok`. **Rama de trabajo: `NokNokQA`** (Eduardo Hernández, 09/12/2026; sale de `main`). `develop`/`main` son de enero y ya no se usan. El repo trae un `CLAUDE.md` de Eduardo con el contexto completo (léelo primero). Revisado el 09/12/2026.

> El clon local ya está en `NokNokQA` y limpio (09/12).

## Proyectos
| Carpeta | Qué es | QA (IIS, `investigacion.iqsec.com.mx`) |
|---|---|---|
| `AuthenticationServer/` | API .NET 8: registro, passkeys FIDO2, login, OTP, enlace de dispositivo, recuperación | **:8013** (publicación en `publishNN`) |
| `DeviceLinkSocket/` | WebSocket .NET 8 del enlace (escucha `pg_notify`, avisa a la web, manda push FCM) | **:8016** (publicación en `publishWS`) |

- **BD:** PostgreSQL `dbellave` en `18.119.255.163`, usuario `app_dbellave`; esquemas `autenticacion` y `websocket`. Scripts SQL en `*/DataBase/Scripts/`. Inventario, herramientas y flujo **respaldo → réplica → Dev** en [`base_de_datos.md`](base_de_datos.md).
- **Patrón:** Controller → Service → Repository (Dapper + funciones de PostgreSQL). Respuestas `{success, statusCode, message, data}`.
- **Equipo:** Eduardo (backend), **René** (web, Lisardo Rene Morgado), **José = Alberto** (móvil). Tareas en Asana "Producto NokNok - Certificación Fido 2".

## Endpoints (NokNokQA)
| Controller | Endpoints |
|---|---|
| `UserRegistration` | `CreateIndentityMobile`, `CreateIndentityWeb`, `RegisterMobile`, `RegisterWeb`, `GetIdentityIdByEmail/{email}`, `RecoverPassWord` |
| `Utilities` | `SendCodeEmail`, `VerifyCodeEmail`, `SendCodeSms`, `VerifyCodeSms` (FielNet; límites: 5 fallos → 15 min, 3 envíos/10 min, 20 req/min por IP) |
| `Challenge` | `OptionsPassKey`, `OptionsPassKeyLogin` (aceptan `origin`) |
| `Authentication` | `RegisterPassKey`, `ValidatePassKey`, `LoginWeb`, `LoginMobile` (JWT), `GetCredentials/{id}`, `DeleteCredential`, `Logout` |
| `DeviceLink` | `LinkQr`, `ServerPublicKeys`, `ConfirmLink` |
| `Recovery` (**HU-005, listo, falta desplegar**) | `Start`, `VerifyCode`, `OptionsPassKey`, `RegisterPassKey` (token de recuperación 10 min; borra passkeys previas, registra celular nuevo, regresa JWT) |

## Passkeys: RP ID por origen (`ConfigPassKey.ResolveRpId`)
| Quién pide | RP ID |
|---|---|
| Web en `investigacion.iqsec.com.mx` o subdominio | `investigacion.iqsec.com.mx` |
| Otra web registrada en `PassKey:Origin/Origins` (`localhost:3443`, `nok-nok.up.railway.app`) | **su propio host** |
| **Android / iOS / sin `origin`** | `PassKey:Domain` normalizado |

- En el registro y la validación, el RP ID sale del origen firmado en `clientDataJSON`.
- **Por qué falla hoy la passkey móvil:** en QA `PassKey:Domain = "localhost"` → el celular recibe `rp.id = localhost`. **Arreglo: `Domain = investigacion.iqsec.com.mx`.** La app móvil no necesita mandar `origin`.
- `.well-known` publicados en `https://investigacion.iqsec.com.mx/.well-known/`: `assetlinks.json` (`mx.com.iqsec.nok_nok`, hash `oi2nTy…`) y `apple-app-site-association` (`HPMM2CQJQ8.mx.com.iqsec.noknok`, `858W7ATM99.mx.com.iqsec.noknok`).

## Enlace de dispositivo (desplegado)
Según el backend: **la web con sesión iniciada** muestra un QR y el celular queda **ligado a la cuenta** (no es un login). Detalle técnico idéntico al usado por la app (QR ECDSA, ECIES, socket, push FCM con el proyecto Firebase `demollaveesttal`, llaves en el almacén de Windows). Orígenes del socket en `Socket:AllowedOrigins` (cada web nueva va ahí y en `PassKey:Origins`).

## Pendientes y riesgos (del `CLAUDE.md`)
1. HU-005: desplegar y probar contra el servidor real.
2. Pruebas integrales del enlace con app y web (11/12).
3. **Backend del inicio de sesión por QR (HU-003/004): no existe** ni tiene tarea. La web Fido2Bank usa el enlace como login.
4. Riesgos: `OptionsPassKey` + `RegisterPassKey` públicos y aceptan cualquier `identityId` (cualquiera puede agregar una passkey a otra cuenta); `LinkQr` recibe `identityId` en el body (debería salir del JWT); `GetIdentityIdByEmail` público revela si un correo tiene cuenta; falta "¿es tu dispositivo?" en la web.

## Hallazgos adicionales
| Riesgo | Detalle |
|---|---|
| Alto | `appsettings.json` **sigue versionado** en `NokNokQA` (versión de enero, con la cadena de conexión de entonces; el `CLAUDE.md` dice que ya no se versionan). La contraseña quedó en el historial: rotarla y sacar el archivo del repo (`git rm --cached` + `.gitignore`) |
| Alto | Errores no controlados regresan detalles de PostgreSQL al cliente |
| Medio | Validaciones FIDO2 fallidas salen como 500 (deberían ser 400) |
| Medio | Push del socket con Firebase `demollaveesttal`; las apps usan `journey-comercial` → el push no llega |

# MVP · Qué revisar para el multicliente

> 📐 **Documento de diseño** (requisitos del backend multicliente y decisiones D1–D14). No lleva pendientes: el orden está en [`plan_de_trabajo/`](plan_de_trabajo/README.md) y las tareas en **Asana**. Decisiones vigentes resumidas en [`decisiones.md`](decisiones.md).


> 10/12/2026 · Revisión del código del API (`NokNokQA`), el socket y la BD (solo lectura). Complementa la §8 de [`analisis_producto.md`](analisis_producto.md). Diseño deliberadamente simple: lo mínimo para que **un segundo cliente** conviva con el primero sin mezclarse.
>
> **10/12/2026: el backend se rediseña para multicliente** (decisión 6). Las secciones 2 a 4 ya no son una lista de cambios sobre el API actual sino **requisitos para el nuevo backend**: lo que hoy es global y debe nacer por cliente. Sobre el API actual (`NokNokQA`, puente) solo se aplican los arreglos de seguridad urgentes.

> 🔄 **AVISO 11/12/2026 (web primero, DEC-18):** quedan **superadas** D4 (código que canjea el backend → **resultado firmado** con `nonce`, DEC-20), D10 (token de enrolamiento S2S → **`userToken` firmado por el cliente**, DEC-19), D13 (aprobar con passkey → **llave del dispositivo**, DEC-24) y D14 (token push en el siguiente uso → `setPushToken` firmado por el dispositivo, HU-F4). El alcance del §1 cambia: el MVP es la **fase 1 web** (F1, C1, C3, C4) en **modo A** (DEC-22). Los §2–§4 (qué es global y debe nacer por cliente) siguen siendo requisitos válidos del backend nuevo (DEC-31).

## 1. Alcance del MVP
- **Un cliente piloto en modo B** (RP ID de Nok Nok), más la app y la web de referencia como "cliente 0".
- Funcionalidades: **F1** enrolamiento (prueba de vida opcional por cliente), **C1** passkey en el mismo dispositivo y **F3** login por QR **seguro** (exclusivo de web; el celular solo aprueba). **Sin contraseña** (es del tercero; F2 retirada).
- Fuera del MVP: F4 push, F5 llave física, modo A, mesa de control completa (en el MVP la configuración se carga por script revisado, con auditoría).

## 2. Dónde vive hoy el supuesto de "un solo cliente"
| # | Punto | Hoy | Archivo / objeto |
|---|---|---|---|
| 1 | **RP ID y orígenes** | Una sola config global: `PassKey:Domain`, `Origin`, `Origins`; `ResolveRpId` decide por origen dentro de esa lista | `Models/Authentication/ConfigPassKey.cs`; usado en `ChallengeService` (l.48, 139) y `AuthenticationService` (l.331, 425) |
| 2 | **Orígenes del socket** | `Socket:AllowedOrigins` global (si está vacío, **acepta cualquiera**) | `DeviceLinkSocket/Endpoints/DeviceLinkSocketHandler.cs:142` |
| 3 | **`.well-known`** | Archivos fijos en IIS con una sola app Android y dos iOS | `investigacion.iqsec.com.mx/.well-known/` |
| 4 | **Identidad del usuario** | `users.email` **único global**; `get_identity_by_email(p_email)` sin cliente | BD `autenticacion.users`, función `get_identity_by_email` |
| 5 | **Funciones de BD** | Ninguna recibe cliente: todo por `identityid` o `email` | 28 funciones de `autenticacion`/`websocket` |
| 6 | **JWT** | Solo `jti = identityId`, HS256 con un secreto global, **2 min**; sin cliente. En el backend nuevo **no hay JWT de sesión** (D13) | `Utils/GenerateJwt.cs` |
| 7 | **Autorización** | **Ningún endpoint tiene `[Authorize]`**: `AddJwtBearer` está configurado pero nada lo exige. Todo el API es anónimo | `Controllers/*.cs`, `Extensions/AplicationServiceExtension.cs:65` |
| 8 | **OTP** | Proveedor Fielnet global y modo dev/real leído de `mesa_configuracion` (otro producto). **Se queda así** (10/12): Fielnet tarifica | `Services/WSFielnetService.cs`, `Repositories/WSFielnetRepository.cs` |
| 9 | **Push** | Un archivo de credenciales Firebase global (`FireBase:CredentialsFile`) | `DeviceLinkSocket/Services/PushNotificationService.cs` |
| 10 | **Llaves del QR** | Un par firma/cifrado global (almacén de Windows **o PEM**, ya soporta ambos) | `Services/ServerKeyService.cs` |
| 11 | **Apps** | Paquete/hash Android y TeamID/bundle iOS solo en `Origins` y `.well-known` | config + IIS |

## 3. Decisiones de diseño a revisar
| # | Pregunta | Propuesta simple | Por qué |
|---|---|---|---|
| D1 | **¿Cómo sabe el API de qué cliente es cada petición?** | Header `X-NokNok-Client: <clientId>` público en SDK móvil y web; el API **lo cruza** con el origen firmado en `clientDataJSON` (web: `https://…`; Android: `android:apk-key-hash:…`; iOS: origen del dominio) | El `clientId` solo no es secreto; el origen firmado por el navegador/SO sí es confiable. Si no coinciden, 403 |
| D2 | **¿Un usuario pertenece a un cliente o es global?** | **Por cliente**: `users (clientid, email)` único. El mismo correo en dos clientes = dos identidades | Los clientes no deben ver ni compartir usuarios; aislamiento simple |
| D3 | **Vínculo con el usuario del tercero** | Columna `externaluserid` opcional en `users` | El tercero conserva sus usuarios (premisa del SDK) |
| D4 | **¿Qué recibe el backend del tercero al terminar?** | ✅ Acordado 10/12: un **código de un solo uso** (vida corta) que la web o la app del tercero pasa a **su** backend, y este lo **canjea** con el API de Nok Nok usando su credencial de servidor. Respuesta: usuario (`externalUserId`), cliente, método (`passkey`/`qr`/`push`) y hora. El tercero crea **su propia sesión** | Patrón de OAuth (*authorization code*): nada verificable viaja por el navegador, no hay llaves que publicar (JWKS) ni JWT que validar del lado del tercero |
| D5 | **¿El RP ID en modo B es uno para todos?** | Sí: `investigacion.iqsec.com.mx` (luego `auth.noknok…`). Cada cliente agrega **sus orígenes y apps** | Una passkey creada en el cliente X sirve para el RP ID de Nok Nok; el aislamiento lo da D2 + validar origen ↔ cliente al usarla |
| D6 | **Llaves del QR por cliente** | **Globales en el MVP**; el QR lleva el `clientId` dentro de lo firmado | Menos llaves que operar; se separan después si un cliente lo pide |
| D7 | **Push por cliente** | ✅ Decidido 10/12: canal **del cliente** o **de Nok Nok** (`analisis_producto.md` §5.5). Fuera del MVP (F4); dejar en `client_config` las columnas `push_channel` y la referencia a la credencial en bóveda | No bloquea F3 |
| D8 | **OTP** | ✅ Decidido 10/12: **se queda en `mesa_configuracion`/Fielnet**, global para todos los clientes. El backend nuevo lo lee con un usuario de solo lectura limitado a esa función | Fielnet es quien tarifica el envío de OTP |
| D10 | **¿Cómo inicia el enrolamiento sin contraseña?** | ✅ Acordado 10/12: el backend del tercero (ya autenticó al usuario) pide al API, de servidor a servidor, un **token de enrolamiento** de un solo uso y vida corta con su `externalUserId`; el SDK lo presenta una vez para crear la passkey y se consume | El tercero es el ancla de confianza; evita que cualquiera enrole una cuenta ajena |
| D11 | **Prueba de vida** | Opcional: bandera `liveness` en `client_config` | Decidido 10/12 |
| D13 | **¿Hay JWT de sesión dentro de Nok Nok?** | ✅ Acordado 10/12: **no**. Enrolamiento: token de enrolamiento (D10). Login y aprobaciones (C1, F3, F4): **firma de la passkey** sobre el challenge en ese momento. Salida al tercero: código de un solo uso (D4) | La firma de la passkey prueba dueño y presencia del usuario; un JWT de sesión no agrega nada y sería un secreto más que custodiar |
| D14 | **Operaciones del celular sin interacción** (p. ej. Firebase cambia el token push) | ✅ Acordado 10/12: el token push se **actualiza en el siguiente uso de la passkey** (login o aprobación); el SDK guarda el token nuevo pendiente hasta entonces | Lo más simple. Costo: si el token cambia, el push no llega hasta que el usuario vuelva a usar la app. Alternativa a futuro: llave del dispositivo en Keystore/Secure Enclave |
| D12 | **Vigencia del QR/push** | 180 s (HU) como base; `qr_ttl`/`push_ttl` por cliente, mínimo 30 s; la web regenera el QR al vencer | Decidido 10/12 |
| D9 | **Dónde vive la config** | Tablas en el esquema `autenticacion` (o uno nuevo `control`), leídas con caché; cambios por script revisado + `audit_log` | Mesa de control mínima sin construir la consola todavía |

## 4. Requisitos por pieza (para el backend nuevo)
**BD** (migración compatible hacia atrás: el cliente actual pasa a ser `client 0`)
- `client` (id, nombre, modo `B`, rpid, estado), `client_origin` (origen web), `client_app` (android hash / ios TeamID.bundle), `client_config` (otp, vigencias), `audit_log`.
- `clientid` en `identities` (y por herencia todo lo demás); `users` único `(clientid, email)`; `fido2credentials` + `rpid`, `deviceid`; índice único `credentialid`.
- Columnas `users.password*` sin uso (se retira la contraseña); borrar después de migrar.
- Funciones con `p_clientid` (nuevas versiones, sin romper las actuales mientras se migra).

**API**
- Middleware que resuelve el cliente (D1) y lo deja en el contexto; `ResolveRpId` y `GetAllowedOrigins` leen del cliente, no de `appsettings`.
- **Retirar la contraseña:** `LoginWeb`, `LoginMobile`, `RecoverPassWord` y la contraseña en registro/recuperación.
- **Sin JWT de sesión** (D13). Cada operación prueba quién es con lo que le corresponde: token de enrolamiento (D10), firma de passkey (login y aprobaciones) o credencial de servidor del cliente (canje del código, D4). La identidad nunca sale del body.
- F3 seguro: la aprobación (`ConfirmLink` o su sucesor) exige una **firma de passkey** de una credencial de la **misma identidad y cliente** que el QR, sobre el challenge del QR; al aprobar, el API genera el **código de un solo uso** para la web (D4).
- Endpoint de canje del código para el backend del tercero.
- `.well-known` generados desde `client_app` / `client_origin`.

**Socket**
- `AllowedOrigins` desde `client_origin`; **rechazar si la lista está vacía** (hoy acepta todo).

**SDK móvil / web**
- Inicialización con `clientId` y entorno; mandar el header en cada llamada.
- Al terminar un login, el SDK entrega el **código de un solo uso** a la app/web del tercero (no guarda sesión). En Keystore/Keychain solo van el `deviceId` y el token push pendiente (D14).
- Web de referencia (Fido2Bank): su BFF hace de "backend del tercero": canjea el código y crea una cookie `HttpOnly; Secure; SameSite`.

## 5. Orden sugerido
**API actual (puente, QA):**
1. Activar autorización (punto 7), `ConfirmLink` con dueño, `PassKey:Domain`, Firebase. Nada de multicliente. (Superusuario: se queda en Dev; usuario dedicado al pasar a QA/producción y en el backend nuevo.)

**Backend nuevo (multicliente desde el inicio):**
1. Diseño: modelo de datos con `clientId` (secciones 2–4 como requisitos), contrato OpenAPI `/v1`, código de un solo uso y su canje (D4), token de enrolamiento (D10), sin JWT de sesión (D13).
2. Base propia de Nok Nok con migraciones; configuración por cliente en tablas (`client`, `client_origin`, `client_app`, `client_config`, `audit_log`).
3. F1 + C1 (enrolamiento y passkey) con RP ID/orígenes por cliente y `.well-known` dinámicos.
4. F3 seguro (QR con dueño, firma de passkey, sesión de servidor), reutilizando el formato ECIES actual y sus vectores.
5. Cliente 0 (apps y web de referencia) y cliente piloto dados de alta por script; SDK nativos y web apuntando al nuevo backend.
6. Retirar el API actual.

## 6. Preguntas para el equipo
1. ¿El cliente piloto ya está definido? ¿Qué plataformas usa (web, Android, iOS)?
2. ¿Los usuarios de un cliente pueden existir en otro con el mismo correo? (D2 asume que sí, separados.)
3. ~~¿Qué recibe el backend del tercero?~~ ✅ código de un solo uso que canjea (D4).
4. Para el backend nuevo: ¿se queda en .NET 8? ¿funciones de PostgreSQL o SQL en el repositorio? ¿despliegue en contenedores?

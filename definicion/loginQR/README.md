# Nok Nok · Login / enlace por QR: mapa del trabajo

Objetivo: **iniciar sesión en la web sin contraseña.** La web muestra un QR, el usuario lo escanea desde el **Home de la app** (donde ya tiene sesión) y la web entra al recibir `LINKED` por el socket. Para esto se usan los servicios de "enlace de dispositivo" (DeviceLink) del backend. La web, por ahora, es un proyecto de **Python para pruebas**.

**No se sigue la planeación de las HU.** Se usan los servicios que el backend (Eduardo Hernández) ya publicó en QA, documentados en sus tareas de Asana del proyecto "Certificación Fido 2":

| Servicio | Lo usa | Tarea Asana |
|---|---|---|
| `POST :8013/DeviceLink/LinkQr` `{identityId}` → `{sessionId, expiresAt, expiresIn, qrImage}` | Web | 1220437008884159 |
| `GET :8013/DeviceLink/ServerPublicKeys` → `{signingKey, encryptionKey}` | App | 1220444126282378 |
| `POST :8013/DeviceLink/ConfirmLink` `{sessionId, epk, ct}` → `{deviceId, identityId}` | App | 1220437382366305 |
| `wss :8016/ws/device-link?sessionId&identityId` (LISTENING / LINKED / EXPIRED / CANCELED) | Web | 1220444128262245 |
| `GET :8013/UserRegistration/GetIdentityIdByEmail/{email}` | Web (para obtener el identityId) | — |

Host: `investigacion.iqsec.com.mx`. Swagger: `https://investigacion.iqsec.com.mx:8013/swagger/v1/swagger.json`.

## Flujo
1. **Web:** correo → `identityId` → `LinkQr` → muestra el QR y escucha el socket.
2. **App:** Home → "Escanear código QR" → lee el QR `{"v":1,sid,ch,exp,sig}`.
3. **App:** `ServerPublicKeys` → verifica la firma (ECDSA P-256). Si falla, refresca las llaves una vez.
4. **App:** cifra `{sid, ch, modelo, marca, os}` con ECIES (ECDH P-256 + HKDF-SHA256 + AES-256-GCM) → `ConfirmLink`.
5. **Backend → socket → web:** `LINKED` con los datos del dispositivo.

Decisiones:
- ~~Sin `pushToken` ni Firebase.~~ (02/12, primera versión) El swagger de ConfirmLink solo pide `sessionId`, `epk` y `ct`.
- **02/12 (Alberto): se agrega Firebase.** El `pushToken` va **opcional** dentro de `ct`: si no se obtiene el token, el enlace sigue igual.
- **02/12, corrección:** el backend **sí exige `pushToken`** (400 "Los datos del dispositivo son invalidos" sin él, comprobado en iOS). El swagger no lo muestra porque va cifrado dentro de `ct`.
- **02/12 (Alberto): el token FCM se precarga al iniciar la app** y se actualiza en `onNewToken`, para que al escanear ya esté listo. Va en memoria y **no en preferencias**: Firebase ya lo guarda en el equipo y solo cambia en casos puntuales (reinstalación, borrado de datos, rotación), cuando llama a `onNewToken`. No se refresca por tiempo. Lo que sí hace falta es avisarle al backend cuando cambie (servicio pendiente).
- **02/12 (Alberto): aclaración del objetivo.** El QR es para **login web sin contraseña**; "enlace" es solo el mecanismo.
- **Riesgo (nota):** `ConfirmLink` no pide que el teléfono demuestre que es dueño de la cuenta del QR (no manda token de sesión ni firma con passkey). Para login, alguien podría escribir el correo de otra persona en la web y aprobar con su propio teléfono. Lo debe resolver el backend: firmar el challenge con la passkey (como el diagrama 02) o mandar el token de sesión de la app.
- **Ojo:** el `google-services.json` es del proyecto Firebase **journey-comercial**, pero según Eduardo el socket manda el push con las credenciales de **demollaveesttal**. Si no coinciden, FCM rechaza el token (SenderId mismatch): el enlace funciona, pero **no llega la notificación**. Hay que confirmarlo con Eduardo.
- La **vigencia del QR (120 s) la valida solo el backend**. Así un reloj adelantado en el teléfono no rechaza QR válidos.

## Cronología
| Fecha | Qué pasó | Dónde |
|---|---|---|
| 11–30/11/2026 | El backend publica LinkQr, ServerPublicKeys, ConfirmLink y el socket en QA | Tareas Asana (arriba) |
| 02/12/2026 | Se revisa el swagger: ConfirmLink sin pushToken | — |
| 02/12/2026 | App: sección "Escanear código QR" en el Home + pantalla de escaneo (Android completo, iOS stub) | `app/cambios.md` |
| 02/12/2026 | Web de pruebas en Python (aiohttp), probada contra QA hasta el socket (cierre 4404 con sesión inventada) | `web/` |
| 02/12/2026 | Firebase en Android: token FCM en ConfirmLink, servicio de mensajes, canal y permiso de notificaciones | `app/cambios.md` |
| 02/12/2026 | Token FCM precargado al iniciar la app y actualizado en `onNewToken` | `app/cambios.md` |
| 02/12/2026 | Primera prueba en un equipo físico (OnePlus DN2103, Android 13): cuenta creada `alberto.marin@iqsec.com.mx` (identityId 504aa95b-…). `RegisterPassKey` falla por el origen de Android en el backend | `pendientes.md` |
| 02/12/2026 | **Primer enlace exitoso de punta a punta** (14:42): QR leído → llaves → firma válida → token FCM → ConfirmLink 200 → web LINKED (deviceId 119f5f37-…, OnePlus DN2103, Android 13) en menos de 1 s. **El push no llegó** (ver pendientes) | — |
| 02/12/2026 | iOS: la app se queda en blanco (Kotlin sí arranca: llega el log de ubicación). Se agregan el script `iosApp/scripts/correr_ios.sh` y el manual `Documentation/Correr_iOS_sin_Xcode.md` para correrla sin abrir Xcode. Con el código actual compilado por el script **abre el Login** (iPhone 12, iOS 27.2): el blanco era la compilación vieja | `app/cambios.md` |
| 02/12/2026 | **iOS: lector (AVFoundation, Kotlin) y cifrado (CryptoKit, Swift vía `EnlaceCryptoBridge`)**. En el iPhone 12: QR leído → llaves → **firma válida** → cifrado → ConfirmLink. El backend **descifra bien** pero responde 400 "Los datos del dispositivo son invalidos" porque **falta `pushToken`** (iOS no tiene Firebase). Confirmado con un QR vigente | `app/cambios.md` |
| 02/12/2026 | Firebase en iOS: `GoogleService-Info.plist` (journey-comercial, app iOS `mx.com.iqsec.noknok`, lo agregó Alberto), pod `FirebaseMessaging ~> 12.0`, `aps-environment`, AppDelegate con token FCM → Kotlin, permiso de notificaciones en el Home | `app/cambios.md` |
| 02/12/2026 | **Login web por QR exitoso en iOS** (15:11, iPhone 12, iOS 27.2): token FCM al iniciar → QR leído → firma válida → token listo → ConfirmLink 200 → web LINKED (deviceId 95f6d7bd-…). Android e iOS quedan iguales | — |
| 02/12/2026 | iOS manda el identificador real del equipo (`iPhone13,2`, vía `uname`) en lugar de "iPhone" | `app/cambios.md` |
| 02/12/2026 | **Reestructura, fase 1 (seguridad):** logs y HTTP solo en debug, ATS encendido, sin backup, network_security_config, R8 en release | `seguridad_fase1.md` |
| 02/12/2026 | OTP: las 6 celdas se ajustan al ancho (32–44 dp) porque en el modal se cortaba la última (iPhone 12 / OnePlus). Logs de error HTTP con el motivo del servidor en debug (`NOK_Http`). Logs de Kotlin en iOS por `NSLog` | `app/cambios.md` |
| 02/12/2026 | iOS: crash por `NSLog("%@", …)` desde Kotlin (vararg) al cambiar los logs; corregido (texto como formato con `%` escapado). OTP OK en el iPhone. Passkey iOS: Face ID crea la credencial pero `RegisterPassKey` da 500 por origen sin puerto; el de Android ya lo agregaron | `pendientes.md` |
| 02/12/2026 | Passkey Android: el origen ya pasa; ahora `RegisterPassKey` da 500 "RPID hash does not match" porque el backend tiene rpId `localhost`. OTP con 6 celdas probado | `pendientes.md` |
| 02/12/2026 | Script `diagnostico/diagnostico_fido2.py`: revisa rp.id y prueba origen iOS/Android contra RegisterPassKey sin registrar nada. Primera corrida: **QA ya no tiene las cuentas de hoy** (otra BD o reinicio) y el 500 expone detalles de PostgreSQL | `diagnostico/README.md` |
| 02/12/2026 | Script corrido con cuenta nueva: orígenes iOS/Android ✓, **solo falta `PassKey:Domain`** (rp.id = localhost) | `diagnostico/README.md` |
| 02/12/2026 | Textos de la app y de la web cambiados a "Iniciar sesión en la web" / "Sesión iniciada" | `app/cambios.md` |
| 02/12/2026 | Web: corregido el identityId anidado de GetIdentityIdByEmail (`data.identityId.identityId`), que causaba un 400 en LinkQr | `web/static/index.html` |

## Estructura
```
loginQR/
├── README.md        ← este mapa (cronología y decisiones)
├── pendientes.md    ← lista viva de lo que falta
├── seguridad_fase1.md ← hallazgos de seguridad y qué se corrigió
├── mensaje_backend_passkey.md ← mensaje para backend (config FIDO2 Android/iOS)
├── config_fido_2.png ← captura del appsettings PassKey (de Alberto)
├── diagnostico/     ← script de consola que revisa la config FIDO2 del API (ver diagnostico/README.md)
├── app/
│   └── cambios.md   ← qué se tocó en la app KMP, cómo probar, estado por plataforma
└── web/             ← proyecto Python de pruebas (ver web/README.md)
```

## Convención
- Cada avance se agrega a la **cronología** con fecha y se actualiza `pendientes.md`. Lo pendiente se tacha (`[x]`) y no se borra.
- Lo que cambie en la app va en `app/cambios.md`: archivos, decisiones y resultado de las pruebas.
- Las decisiones nuevas van en "Decisiones", con la fecha y quién las tomó.
- Diseño anterior y diagramas: `../diagramas/` (03_enlace_dispositivo.puml).

# Diagramas del prototipo · Nok Nok (historial)

> 🔒 **Historial del prototipo** (nov–dic 2026). La arquitectura objetivo y los diagramas por HU están en [`../README.md`](../README.md).

| Archivo | Qué muestra |
|---|---|
| `01_inicio_sesion_web_qr.puml` | Flujo completo visto desde el portal web: crear la solicitud, abrir el WebSocket, mostrar el QR, recibir la aprobación y crear la sesión. |
| `02_autenticacion_qr_movil.puml` | Detalle del lado móvil: escanear el QR, confirmar, firmar con la passkey (Credential Manager / AuthenticationServices) y validar en el servidor. |
| `03_enlace_dispositivo.puml` | Enlace del móvil por QR, según el backend implementado: LinkQr y socket en la web; en la app ServerPublicKeys, verificar el QR, ConfirmLink cifrado (ECIES) y push por FCM. |

## Enlace de dispositivo

> Actualizado el 2026-12-02 con lo que implementó el backend (Eduardo Hernández, tareas del 11 al 30 de nov en "Certificación Fido 2"). Los formatos exactos y los ejemplos de Kotlin y Swift están en los comentarios de esas tareas.

### Servicios listos (QA)
| Servicio | Quién lo usa | Tarea |
|---|---|---|
| `POST https://investigacion.iqsec.com.mx:8013/DeviceLink/LinkQr` `{identityId}` → `{sessionId, expiresAt, expiresIn, qrImage}` | Web | 1220437008884159 |
| `GET  https://investigacion.iqsec.com.mx:8013/DeviceLink/ServerPublicKeys` → `{signingKey, encryptionKey}` | App | 1220444126282378 |
| `POST https://investigacion.iqsec.com.mx:8013/DeviceLink/ConfirmLink` `{sessionId, epk, ct}` → `{deviceId, identityId}` | App | 1220437382366305 |
| `wss://investigacion.iqsec.com.mx:8016/ws/device-link?sessionId&identityId` (LISTENING / LINKED / EXPIRED / CANCELED) | Web | 1220444128262245 |

### Cómo quedó (vs. lo acordado el 12 de nov)
- **Cifrado:** en lugar de RSA se usó curva elíptica P-256. El servidor tiene **dos pares de llaves**: uno de firma (ECDSA, para firmar el QR) y otro de cifrado (ECIES = ECDH + HKDF-SHA256 + AES-256-GCM). Es la opción C (ECDH). Con eso se resuelve el límite de tamaño de RSA.
- **La app genera una llave efímera** por cada envío, solo para cifrar. No genera ni guarda llaves propias del dispositivo.
- **QR:** `{"v":1, sid, ch, exp, sig}`, con la firma sobre `v1|qr|{sid}|{ch}|{exp}`. **Vigencia de 120 s**, de un solo uso. Un QR nuevo cancela el anterior.
- **Un solo envío desde la app:** el challenge y los datos del dispositivo van juntos y cifrados a `ConfirmLink`. Ya no hay un paso separado para validar el challenge ni `tokenEnlace`.
- **Respuesta:** `{deviceId, identityId}`. **No regresa token de sesión.**
- **Push:** se manda por **FCM en ambas plataformas**. En iOS se envía el token de FCM (`Messaging.messaging().token`), **no** el de APNs. Lo envía el socket al quedar enlazado: `data.type = "device_linked"`.
- **Errores de ConfirmLink:** 400 (no se pudo descifrar, datos inválidos, challenge incorrecto o QR vencido), 404 (la sesión no existe) y 409 (ya usado o cancelado). El body es texto, no JSON.
- **Llaves públicas:** se pueden guardar en caché por `kid`. Si la firma del QR no valida, se vuelven a pedir y se reintenta una vez.

### Pendientes para preguntarle al backend
1. **Credencial de la app después de enlazar.** ConfirmLink no regresa token. ¿Con qué se autentica la app para crear la passkey (paso 6)?
2. **Servicios que aún no existen:** actualizar `pushToken` (`onNewToken`), desenlazar y listar dispositivos.
3. **Cuántos dispositivos por usuario**, y si uno nuevo reemplaza al anterior o se suma.
4. **Reloj del celular:** la app descarta el QR si `exp` ya pasó según su hora. Si el reloj del equipo va adelantado, rechazaría QR válidos. Se puede dejar que solo el backend valide la vigencia.

### Resuelto
- Sin permiso de notificaciones sí se puede enlazar: el token de FCM se obtiene igual. Lo único es que no se muestra el aviso "Dispositivo enlazado".
- El tamaño de los datos dejó de ser problema gracias a ECIES. La vigencia quedó en 120 s.

### App (KMP), lo que falta hacer
- Lector de QR: CameraX + ML Kit en Android y AVFoundation en iOS.
- `verifyQr` y `encryptLinkPayload`: `java.security`/`javax.crypto` en Android (API 26+) y CryptoKit en iOS (14+). Se pueden adaptar los ejemplos de las tareas.
- Firebase Messaging en ambas plataformas. En iOS hay que registrar la app en el proyecto `demollaveesttal` y cargar la llave de APNs.
- Manejar el push `device_linked`.
- Guardar `deviceId` e `identityId` de forma segura (DataStore cifrado / Keychain).
- Permisos: cámara y, opcionalmente, notificaciones (`POST_NOTIFICATIONS` en Android 13+).

### Web (Angular)
- Integración documentada para René en la tarea de LinkQr. Orígenes permitidos en el socket: `https://localhost:3443` y `https://investigacion.iqsec.com.mx`.

## Inicio de sesión web con QR (01 y 02)

### Flujo acordado (difiere de HU003/HU004)
- La cuenta y la passkey se crean **solo en el móvil**.
- Para entrar a la web: el portal abre un **WebSocket** y muestra un **QR**. La app, que ya tiene sesión, lo escanea y **firma el challenge con la passkey**. El servidor valida la firma y avisa a la web por el WebSocket.

### Por definir
1. **Contenido del QR**: `loginRequestId + challenge + rpId + expiresAt`, o solo `loginRequestId` y que la app pida las opciones al servidor.
2. **Expiración del QR** (las HU dicen 3 min).
3. **Origin en el servidor**: la assertion firmada desde la app trae el origin de la app (`android:apk-key-hash:...` en Android), no el del dominio web. El servidor debe aceptarlo.
4. **Entrega de la sesión a la web**: el diagrama manda un código de un solo uso por el WebSocket y la web lo canjea por HTTPS, en lugar de mandar el token directamente.
5. **QR reenviado**: la app debe mostrar de qué navegador, SO y ubicación viene la solicitud antes de "Autorizar".

## Cómo verlos
- VS Code: extensión *PlantUML* (jebbs.plantuml), `Alt+D` para la vista previa.
- En línea: https://www.plantuml.com/plantuml

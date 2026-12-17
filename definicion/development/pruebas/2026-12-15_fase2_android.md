# 15/12/2026 · Fase 2 del SDK Android contra el API v1 de QA

> SDK `sdk_fido2bank_android` (`Dev`, sin commit) · API `http://18.119.255.163:9020` · cliente QA-POSTMAN · web `../web_prueba/`.

## 1. Pruebas unitarias (Mac)
`./gradlew :sdkfido2bank:testDebugUnitTest` → **13/13 en verde**.

| Suite | Casos |
|---|---|
| `QrVerifierTest` (8) | QR de vínculo y de login aceptados; alterado, otra llave y `kid` desconocido rechazados; rotación por `kid`; **QR real de QA aceptado**; formato viejo de 7 partes rechazado |
| `DeviceSupportTest` (5) | `jti` y `sub` del userToken; token mal formado; mensajes `v1\|approve\|…` y `v1\|device-proof\|…`; correo enmascarado; alias por vínculo |

## 2. Web de prueba contra QA (Mac)
| Caso | Resultado |
|---|---|
| `GET /api/config` | OK · llave del cliente **FALTA** |
| Login con celular, canal QR (`POST /v1/login/device`) | 200 · `requestId`, QR de 8 partes, `ticket`, vence en 180 s |
| Login con celular, canal PUSH | 200 · `matchNumber` (30), vence en 120 s |
| Socket `/v1/events` reenviado por SSE | Llega `PENDING{expiresAt}` |
| `POST /api/token` (userToken) | `SIN-LLAVE`, como se esperaba |

## 3. App demo en el celular
**Equipo:** Samsung Galaxy S23 Ultra (SM-S918B), Android 17 (API 37), por USB con `adb reverse tcp:8080 tcp:8080`. A las 12:59 no se detectaba; a las 13:33 sí.
**Cómo se manejó:** desde la Mac con `adb shell input` (toques y texto) y el registro de la demo en logcat (`adb logcat -s NokNokDemo NokNok`). Para no depender de la cámara, la demo tiene el campo **"Texto del QR (pruebas)"**, que corre el mismo flujo que el lector.

### Resultados (13:34–13:37, sin la llave de QA-POSTMAN)
| # | Caso | Resultado | Evidencia |
|---|---|---|---|
| A1 | Inicializar | **OK** | `init → … passkey=true · llave física=true` |
| A2 | QR de login real de QA, sin cuenta | **OK** · `NN-NO-ACCOUNT` | La firma pasó (si no, daría `NN-QR-INVALID`) |
| A3 | Mismo QR con el `requestId` alterado | **OK** · `NN-QR-INVALID` | Antes descargó las llaves: `GET /v1/keys` → 200 |
| A2b | Push simulado (requestId real), sin cuenta | **OK** · `NN-NO-ACCOUNT` | — |

Corregido durante la prueba: con `debugLogs` el SDK no escribía las peticiones HTTP en logcat (el logger por defecto de Ktor no llega a Android); ahora van por `NNLog` y se ve, por ejemplo, la respuesta de `/v1/keys`. Los encabezados sensibles salen ocultos.

### Pendientes (necesitan la llave del cliente para vincular)
Resultado esperado de cada caso:

| # | Caso | Pasos en la demo | Esperado |
|---|---|---|---|
| A1 | Inicializar | Inicializar | Log `init` con passkey/llave física soportadas |
| A2 | QR sin cuenta | Escanear QR de login (web, canal QR) | `NN-NO-ACCOUNT` (la firma del QR se verificó; sin cuenta vinculada) |
| A3 | QR ajeno | Escanear cualquier otro QR | `NN-QR-INVALID` |
| A4 | Vincular modo B | Modo B: vincular → huella | `OK · vinculado`; aparece la cuenta; en la web, **Listar** muestra `DEVICE` |
| A5 | Estado | Estado → huella | `ACTIVE` |
| A6 | Aprobar por QR | Web: canal QR → app: escanear → huella (contexto) → "Sí, soy yo" → huella | Web: `SCANNED` y luego `APPROVED` con resultado válido y nonce coincidente |
| A7 | Rechazar por QR | Igual que A6 → "No fui yo" | Web: `REJECTED` |
| A8 | Aprobar por push | Web: canal PUSH → copiar `requestId` → app: Simular push → huella → elegir el número de la web → huella | Web: `APPROVED` |
| A9 | Número equivocado | Igual que A8 eligiendo otro número | Web: `REJECTED` (evento de seguridad) |
| A10 | QR reusado | Escanear otra vez el QR de A6 | Error `NN-USED` o `NN-EXPIRED` |
| A11 | Push token | Enviar push token → huella | `OK` |
| A12 | Desvincular | Desvincular → huella | Cuenta borrada; Estado ya no aparece; en la web el `DEVICE` desaparece |
| A13 | Revocado desde la web | Vincular, luego en la web **Baja del usuario** → app: Estado | `REVOKED` |
| A14 | Modo A | Web: Generar QR de vínculo | `NN-METHOD` (QA-POSTMAN es modo B); requiere un cliente `AUTHENTICATOR` |

## 4. Fase 1 en el celular (13:43–13:44, sin la llave)
| # | Caso | Resultado | Evidencia |
|---|---|---|---|
| P1 | Entrar con passkey (`movil.prueba@example.com`) | **OK** · `NN-CANCELED` al cancelar | `POST /v1/login/options` → 200; Credential Manager abre la hoja "No hay ningún inicio de sesión disponible" (el celular no tiene passkey de esa cuenta; el API manda una credencial falsa estable) |
| P2 | Entrar con llave física | **OK** · `NN-CANCELED` al cancelar | Igual que P1. Falta probar con una llave real (compra en `noknok/compra_llaves/`) |
| P3 | Habilitar passkey | Esperado · `SIN-LLAVE` | La web no puede firmar el userToken sin la llave del cliente |

Pendientes de la fase 1:
| # | Caso | Necesita | Esperado |
|---|---|---|---|
| P4 | Habilitar passkey y entrar con ella | Llave del cliente **y** un cliente cuyo dominio (rpId) publique el `assetlinks.json` con el SHA-256 de la demo, con la app registrada en el cliente | `ENROLLED` y luego `LOGIN` con el nonce. Con QA-POSTMAN (`qa-postman.noknok.mx`) Credential Manager rechaza la creación por dominio (`NN-FIDO`) |
| P5 | Habilitar la misma passkey otra vez | P4 | `NN-DUPLICATE` |
| P6 | Listar, quitar y baja | Llave del cliente | Lista con `PASSKEY`/`SECURITY_KEY`/`DEVICE`; `REMOVED`; `USER_DELETED` |
| P7 | Llave física (NFC o USB-C) | Llave comprada | `ENROLLED` / `LOGIN` |

## 5. Con la llave de QA-POSTMAN (14:00–14:05)
La llave llegó con líneas en blanco entre renglones y no cargaba como PEM; se quitaron (el contenido no cambió). Nok Nok acepta el `userToken` firmado (`/v1/credentials` → 200).

| # | Caso | Resultado | Evidencia |
|---|---|---|---|
| A4 | Vincular modo B (`registerDevice`) | **Bloqueado por el servidor** · `NN-ATTESTATION` | Primero falló por un bug del SDK (abajo), ya corregido. La atestación del S23 es válida (ver abajo) |
| P6 | Listar métodos | **OK** · 0 métodos | `GET /v1/credentials` → 200 |
| P6 | Baja del usuario | **OK** · `USER_DELETED` | `DELETE /v1/user` → 200 |
| P4 | Habilitar passkey | **Bloqueado por el servidor** · `NN-FIDO` | `register/options` 200 → el celular **sí creó** la passkey (gestor del equipo) → `register/verify` 400. Probable: el origen Android de la demo no está registrado en el cliente |

**Bug del SDK encontrado y corregido:** `POST /v1/devices` respondía `NN-VALIDATION · platform y model son obligatorios` porque kotlinx.serialization no enviaba los valores por omisión de los DTO (`platform = ANDROID`, `format = android-key`). Se activó `encodeDefaults` en `sdkJson`.

**Atestación del S23 Ultra (revisada en la Mac con la cadena del celular):** 4 certificados, cada uno firmado por el siguiente hasta la raíz RSA de Google (`f92009e853b6b045`); llave en **StrongBox**; el certificado trae el reto `SHA-256("v1|device-att|{clientId}|{jti}")` y el paquete `mx.com.iqsec.testfido2bank`. El rechazo es del servidor: paquete no registrado en el cliente, nivel StrongBox no aceptado o raíz no reconocida (lo debe revisar Eduardo en su log).

**Diagnóstico desde la Mac** (correo `sdk.diag@example.com`, borrado al final con `DELETE /v1/user`):
| Registro modo B | Resultado |
|---|---|
| Sin atestación, `appId` de la demo (no registrada) | **200** · el servidor no comprueba el `appId` sin atestación (nota T3) |
| Sin atestación, `appId` registrada (`mx.noknok.qa.postman`) | 200 |
| Con atestación vacía | 400 `NN-ATTESTATION` · si llega atestación, la valida aunque el cliente no la exija |

**Datos de la demo para el servidor:** paquete `mx.com.iqsec.testfido2bank`, SHA-256 de debug `A2:2D:A7:4F:2B:88:80:32:23:1F:D1:C6:1E:E1:A1:FB:7D:04:70:D5:25:B1:A7:91:28:0B:51:8C:DD:20:59:30`, origen `android:apk-key-hash:oi2nTyuIgDIjH9HGHuGh-30EcNUlsaeRKAtRjN0gWTA` (el mismo keystore de debug que el prototipo).

## 6. Pantallas del SDK (14:08–14:13)
Eduardo registró `appId` = `mx.com.iqsec.testfido2bank` en QA-POSTMAN. Se repitió: vincular → sigue `NN-ATTESTATION` (14:08:50); habilitar passkey → sigue `NN-FIDO` en `register/verify` (14:09:05; falta el origen Android y el `assetlinks.json` del rpId).

| # | Caso | Resultado |
|---|---|---|
| S1 | Abrir `NokNokScanContract` | **OK** · cámara activa, título, instrucciones, marco azul de 280 dp y ✕ (la captura de pantalla no graba la vista previa) |
| S2 | Cerrar con ✕ | **OK** · la demo recibe `Canceled` |
| S3 | `NokNokPushContract` con un `requestId` real, sin cuenta | **OK** · pantalla de resultado con la ilustración de error y "Este celular no está vinculado a esa cuenta"; "Volver" → `Failed(code=NN-NO-ACCOUNT, …)` |
| S4 | ¿Vincular cuenta? y ¿Eres tú? | Pendiente: necesitan un celular vinculado (bloqueado por `NN-ATTESTATION`) o un cliente `AUTHENTICATOR` |

Ajuste visual: las pantallas pasaron a fondo blanco porque la ilustración de error tiene fondo blanco.

## 7. Push con Firebase en la demo (14:21)
`app/google-services.json` del proyecto **journey-comercial** (ya trae `mx.com.iqsec.testfido2bank`); fuera de git (`.gitignore`). Firebase BoM 35.3.0 y plugin google-services 4.6.0, **solo en la demo**: el SDK no depende de Firebase.

| # | Caso | Resultado |
|---|---|---|
| F1 | Token de FCM al abrir | **OK** · `token listo (fVBjcw5XRIup…)`; se manda en `registerDevice`/`confirmLink` y en "Enviar push token" |
| F2 | Tocar la notificación (simulado con `am start -e requestId <id real>`) | **OK** · inicializa el SDK, abre `NokNokPushContract`, pantalla de error `NN-NO-ACCOUNT` y "Volver" → `Failed` |
| F3 | Push real de Nok Nok | Pendiente: QA no tiene credencial de Firebase (`PUSH_FAILED`) y el celular no está vinculado. Eduardo necesita la cuenta de servicio de **journey-comercial** para QA-POSTMAN (T4) |
| F4 | Notificación desde la consola de Firebase | Se puede probar ya: Messaging → mensaje de prueba al token, con dato `requestId` → la demo muestra la notificación y al tocarla abre el "¿Eres tú?" |

## 8. Web por internet (14:24–14:30)
Túnel de Cloudflare en la Mac → `https://testf2b.marindevsolutions.com` → `http://localhost:8080`, con Basic Auth en todo lo que entra por el túnel.

| # | Caso | Resultado |
|---|---|---|
| T1 | Página sin contraseña | 401 |
| T2 | Página, `/api/config`, `/api/token` con contraseña | 200 |
| T3 | Login con celular (QR) y socket por SSE a través de Cloudflare | 200 · llega `PENDING` |
| T4 | Celular **sin cable** (`adb reverse` quitado): demo con el dominio y la contraseña → Listar métodos | **OK** · `userToken` pedido por el dominio y `GET /v1/credentials` → 0 métodos |

## 9. `assetlinks.json` en el dominio de pruebas (14:35)
Publicado desde la web en `https://testf2b.marindevsolutions.com/.well-known/assetlinks.json` (público; el resto sigue en 401). Google: `assetlinks:check` → **`"linked": true`**. Falta que Eduardo cambie el cliente de pruebas a `rpId` = `testf2b.marindevsolutions.com` con los orígenes web y Android; después se repite P4 (habilitar passkey y entrar).

## 10. De punta a punta con el cliente en `testf2b.marindevsolutions.com` (14:40–14:50)
Eduardo cambió QA-POSTMAN: `rpId` = `testf2b.marindevsolutions.com` y solo acepta ese origen (el de `web.qa-postman.noknok.mx` ahora da `NN-CLIENT`). La web pasó a `NOKNOK_ORIGIN` = `https://testf2b.marindevsolutions.com`. Con el cambio también se resolvió la atestación.

| # | Caso | Resultado | Evidencia |
|---|---|---|---|
| P2b | Habilitar **llave física** usando el gestor del celular | **OK** · `NN-METHOD` "Usa una llave de seguridad (USB o NFC)" | `register/verify` ya pasa dominio y origen; el servidor detecta que no es llave física |
| **P4** | **Habilitar passkey** | **OK** · `ENROLLED` (14:44:09) | `register/options` 200 → huella → `register/verify` 200; Nok Nok la lista como "PASSKEY · Samsung Pass" (también se creó una con Bitwarden) |
| **P4b** | **Entrar con passkey** | **OK** · `LOGIN` con el nonce (14:45:33) | `login/options` 200 → huella → `login/verify` 200 |
| **A4** | **Vincular modo B** | **OK** · `DEVICE_LINKED` (14:46:14) | `POST /v1/devices` 200; aparece "DEVICE · samsung SM-S918B · App QA Postman" |
| **A6** | **Aprobar por QR con las pantallas del SDK** (web abierta en la Mac por el dominio público, QR escaneado con `NokNokScanContract`) | **OK** (14:47:58) | Web: `PENDING` → `SCANNED` → `APPROVED` con resultado válido (firma, `iss`, `aud`, `exp`); demo: `Approved` |
| **A9** | Push con **número equivocado** | **OK** · `REJECTED` | "El numero no coincide. Rechazamos el acceso" (`NN-FIDO`) |
| **A8** | **Aprobar por push** con el número correcto (`NokNokPushContract`) | **OK** (14:49:47) | Web: `APPROVED`; resultado `event: LOGIN`, `method: DEVICE`, `channel: PUSH`, **nonce coincide** |
| — | Push real | `PUSH_FAILED` en el socket | Esperado: QA sin credencial de Firebase |

Notas para Eduardo: tras `APPROVED` el socket cierra con **1006** (el contrato dice 1000); el nombre del celular sale como "App QA Postman" aunque la app es la demo.

Pendientes de esta sesión: A5 (estado), A7 (rechazar por QR), A10 (QR reusado), A11 (push token), A12 (desvincular), A13 (revocado desde la web), P5 (passkey duplicada), passkey en el navegador de la Mac y push real.

## 11. Casos restantes (14:51–14:55)
| # | Caso | Resultado |
|---|---|---|
| **A5** | Estado del celular | **OK** · `ACTIVE` |
| **A11** | Enviar push token (token real de FCM) | **OK** · enviado a 1 cuenta |
| **A7** | Rechazar por QR | **OK** · web: `PENDING` → `SCANNED` → `REJECTED` |
| **A10** | QR ya usado | **OK** · `NN-USED · Ya se usó` (409) |
| P5 | Passkey duplicada | Pendiente (se pausó la sesión) |
| A12 | Desvincular | Pendiente |
| A13 | Revocado desde la web | Pendiente |
| — | Passkey en el navegador de la Mac | Pendiente |

Nota para Eduardo: el "¿Eres tú?" llega sin ubicación (el servidor no resuelve la IP).

Después de estas pruebas: la app y la web muestran el resultado de cada acción debajo de su sección, y hay una guía para el equipo en [`guia_pruebas.md`](guia_pruebas.md).

## 12. Push real (15:48)
Eduardo configuró en el cliente de pruebas la cuenta de servicio de Firebase **journey-comercial** (mismo proyecto que el `google-services.json` de la demo).

| # | Caso | Resultado |
|---|---|---|
| **F3** | Web pide aprobación por push → llega la notificación al S23 → se toca → `NokNokPushContract` → aprobar | **OK** · el socket ya no manda `PUSH_FAILED`; `PENDING` → `APPROVED` (15:48:48) con resultado válido; demo: `Approved` |

## 13. Últimos 4 casos (16:28–16:45)
| # | Caso | Resultado |
|---|---|---|
| **P5** | Passkey duplicada en el celular | **OK** · `NN-DUPLICATE` (el gestor rechaza por `excludeCredentials`: `TYPE_INVALID_STATE_ERROR`) |
| **W1** | Passkey en el navegador de la Mac (Bitwarden) | **OK** · con la passkey sincronizada desde el celular, Bitwarden se niega a crear otra (duplicado, correcto); **entrar** en el navegador → `login/verify` 200 (16:34:51); quitarla desde la web (`REMOVED`) y **habilitar** una nueva → `register/verify` 200 (16:35:49) |
| **C3** | Quitar un método desde la app | **OK** · `remove` quitó solo la de Bitwarden; quedan las demás |
| **A12** | Desvincular | **OK** · `celular desvinculado`; en Nok Nok desaparece el `DEVICE` |
| **A13** | Vincular → baja desde la web → Estado | **Parcial** · la baja borra todo (lista vacía), pero Estado responde `NN-SIGNATURE` (401) en vez de `REVOKED`: la baja **borra** el celular y el servidor ya no lo reconoce. `REVOKED` solo sale tras desvincular |

**Para Eduardo (A13):** que la baja deje el celular como `REVOKED` sin datos personales, o que un celular inexistente responda un código propio (p. ej. `NN-NOT-FOUND` 404). Con `NN-SIGNATURE` la app no distingue "te dieron de baja" de "reloj desfasado", así que el SDK no lo traduce a `REVOKED`.

Notas: una passkey quitada en Nok Nok **sigue en el gestor** (Samsung Pass, Bitwarden) y ya no sirve; se borra a mano. Corregido en la demo: si la clave de la web es incorrecta, muestra "HTTP 401 … (revisa la clave de la web)" en vez de un error de JSON.

**Resumen de la sesión:** todos los casos de las fases 1 y 2 pasan en el S23 Ultra contra QA, salvo A13 (pendiente del servidor) y la llave física (sin llave a la mano).

## 14. Estado tras baja con el cambio de Eduardo (17:26)
Servidor con `NN-DEVICE-UNKNOWN` y SDK ajustado (sin commit). Alberto: entrar con passkey → vincular → Estado `ACTIVE` → baja en la web → Estado.

| # | Caso | Resultado |
|---|---|---|
| **A13** | Revocado tras la baja | **OK** · `GET /v1/devices/me` → 404 `NN-DEVICE-UNKNOWN` → el SDK responde `REVOKED` y borra la cuenta (la demo muestra "Ninguna") |

## 15. Vencidos y cancelados (17:30–17:51)
| # | Caso | Resultado |
|---|---|---|
| **V1** | QR de login vencido (3 min sin escanear) | **OK** · socket `EXPIRED` (17:38:49); el celular lo intenta después → `410 NN-EXPIRED` "La operación venció" |
| **V2** | "Cancelar" en la web con el "¿Eres tú?" abierto, luego "Sí, soy yo" | **OK** · socket `CANCELED` (17:50:46); aprobar → `409`, rechazado. Mensaje: **"Ya se usó"** (ver nota) |
| **V3** | Una push nueva cancela la anterior | **OK** · al crear B, el socket de A recibe `CANCELED`; abrir A en el celular → `409` "Ya se usó" |
| **V4** | Push vencida (2 min sin respuesta) | **OK** · socket `EXPIRED` |
| — | Notificaciones viejas (de vinculaciones anteriores) | **OK** · la demo las ignora porque su `deviceId` ya no es de una cuenta del celular |
| — | Cierre del socket en uso real | **OK** · 1000 en `APPROVED`, `CANCELED` y `EXPIRED` |

**Nota para Eduardo:** una solicitud **cancelada** responde `409 NN-USED` "Ya se usó". Funciona (no se puede aprobar), pero el usuario lee algo falso. Propuesta: `410` con un código propio (`NN-CANCELED`) o el mismo `NN-EXPIRED` con "La solicitud se canceló".

## 16. Hallazgos
| Hallazgo | Nota |
|---|---|
| APK debug de la demo: 111 MB | `material-icons-extended` del SDK (~40 MB de dex en debug) y ML Kit con el modelo incluido (`libbarhopper_v3.so`, 3–6 MB por ABI). Para el AAR conviene usar íconos propios y `play-services-mlkit-barcode-scanning` (el modelo lo baja Play Services) |
| T1 confirmado en la demo | Aprobar pide 2 huellas (contexto + aprobar) |
| Sin `deviceId` en el push | La demo simula el push solo con `requestId` (una cuenta) |

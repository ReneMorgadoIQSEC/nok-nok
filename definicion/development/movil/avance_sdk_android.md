# Avance del SDK Android · integración con el API

> Repo `Android/sdk_fido2bank_android`, rama `Dev`, **sin commit**. Módulos `:sdkfido2bank` (librería) y `:app` (demo). Actualizado: 15/12/2026.
> Compila (`./gradlew :sdkfido2bank:assembleDebug`), la demo corre en un S23 Ultra con Android 17 (pruebas en [`../pruebas/`](../pruebas/README.md)) y pasan las pruebas (`:sdkfido2bank:testDebugUnitTest`, 13/13). JDK 21 (el de `~/.gradle/gradle.properties`).
> Contrato: [`../../nok-nok-api/openapi_v1_20261215_tarde.yaml`](../../nok-nok-api/openapi_v1_20261215_tarde.yaml) (agrega `NN-TIME` y `NN-DEVICE-UNKNOWN`; la versión de la mañana es `openapi_v1_20261215.yaml`) (también en `GET /v1/openapi.yaml`). QA: `http://18.119.255.163:9020`, sin HTTPS.

## 1. Qué ya está hecho
| Pieza | Archivo (`sdkfido2bank/src/main/java/mx/com/iqsec/sdkfido2bank/`) | Estado |
|---|---|---|
| API pública | `NokNok.kt` | **Fases 1 y 2 conectadas** (15/12/2026). Ya no queda ninguna función con `NN-NOT-IMPLEMENTED` |
| Resultado y errores | `api/NokNokResult.kt` | `Success` / `Error(code, message)`; catálogo con todos los códigos del OpenAPI + `NN-NETWORK`, `NN-NOT-INITIALIZED`, `NN-NOT-IMPLEMENTED` |
| Modelos públicos | `api/Models.kt` | `LinkRequest` y `AuthRequest` con constructor interno: guardan el secreto del QR y el challenge sin exponerlos |
| DI manual | `di/ServiceLocator.kt` | `SdkConfig`, dependencias y casos de uso con `lazy` |
| Cliente HTTP | `data/remote/NokNokApi.kt` | Endpoints de la fase 2 (abajo), peticiones firmadas por el celular, errores `{code, message}` tal cual y red → `NN-NETWORK`. El log de encabezados oculta `Authorization`, `X-NokNok-Signature` y `X-NokNok-Link-Secret` |
| DTOs | `data/remote/dto/Phase1Dto.kt`, `Phase2Dto.kt` | Solo los campos que usa el SDK; las opciones WebAuthn y la respuesta del autenticador viajan como JSON sin tocar |
| Casos de uso | `domain/` | Fase 1: `PasskeyUseCase` (enroll, login, list, remove, deleteUser). Fase 2: `LinkDeviceUseCase`, `ApproveLoginUseCase`, `ManageDeviceUseCase` y `DeviceSupport` |
| Cuentas del celular | `data/local/AccountStore.kt` | Una por cliente, con el alias de su llave |
| Passkeys | `platform/PasskeyManager.kt` | Funcional y conectado a la fase 1 |
| Llave del celular | `platform/DeviceKeyManager.kt` | Funcional. Un alias nuevo por vínculo (`nn_<clientId>_<ref>`): si el registro falla se borra la llave nueva y queda la anterior |
| QR | `platform/QrVerifier.kt` | **Formato real:** `{6 campos}\|{kid}\|{firma}`, la firma cubre los 6 campos; llaves JWK de `/v1/keys` elegidas por `kid`. Probado con un QR real de QA |
| Pruebas | `src/test/` | `QrVerifierTest` (8) y `DeviceSupportTest` (5) |
| Pantallas del SDK | `presentation/screens/` (`NN_FlowActivity`, `NN_FlowViewModel`, `NN_FlowScreens`) | Escanear QR (marco 280 dp, ✕, permiso con botón a Ajustes), ¿Vincular cuenta?, ¿Eres tú? (QR: Sí/No; push: 3 números + No fui yo), carga y resultado (check o ilustración de error con el mensaje del API). Si el usuario cancela la biometría se cierra sin error |
| Contratos públicos | `presentation/contracts/NokNokContracts.kt` | `NokNokScanContract` (entrada: token FCM opcional; reconoce QR de vínculo o de login) y `NokNokPushContract` (entrada: `data` de la push). Salida: `api/NokNokScreenResult` = `Linked(account)`, `Approved`, `Rejected`, `Canceled`, `Failed(code, message)` |
| Tema, componentes, textos | `presentation/`, `res/` | Textos de las pantallas en `strings.xml` (`nn_`); `NN_QrScanner` con botón a Ajustes si el permiso se negó para siempre |

## 2. Cómo quedó cada función
### Fase 1
| Función | Pasos |
|---|---|
| `enroll(activity, userToken, method)` | Si el equipo no soporta el método → `NN-NOT-SUPPORTED` sin gastar el token → `POST /v1/register/options` → `PasskeyManager.create` → `POST /v1/register/verify` → resultado `ENROLLED` |
| `login(activity, email, method, nonce)` | `POST /v1/login/options` (sin token) → `PasskeyManager.get` → `POST /v1/login/verify` → resultado `LOGIN` con el nonce |
| `list(userToken)` · `remove(userToken, id)` · `deleteUser(userToken)` | `GET /v1/credentials`, `DELETE /v1/credentials/{id}`, `DELETE /v1/user` con `Authorization: Bearer` → lista o resultado `REMOVED` / `USER_DELETED` |

### Fase 2
| Función | Pasos | Biometrías |
|---|---|---|
| `registerDevice(activity, userToken, pushToken?)` (modo B) | `jti` y `sub` del userToken → llave con atestación `SHA-256(v1\|device-att\|{clientId}\|{jti})` → firma `v1\|device-proof\|{clientId}\|{jti}` → `POST /v1/devices` con `X-NokNok-Client` y `appId` = paquete → guarda la cuenta → resultado `DEVICE_LINKED` | 1 |
| `linkFromQr(text)` (modo A) | Verifica el QR (refresca `/v1/keys` una vez si no cuadra) → `GET /v1/devices/link/{linkId}` con `X-NokNok-Link-Secret` → `LinkRequest` | 0 |
| `confirmLink(activity, request, pushToken?)` | Igual que el modo B, con `linkId` + `secret` como referencia → `Account` | 1 |
| `scanLoginQr(activity, text)` | Verifica el QR → cuenta del `clientId` → `GET /v1/auth/requests/{id}?n={nonce}` firmada → `AuthRequest` | 1 |
| `handlePush(activity, data)` | `data[requestId]` y `data[deviceId]` (o la única cuenta) → `GET /v1/auth/requests/{id}` firmada | 1 |
| `approve(activity, request, matchNumber?)` | Firma `v1\|approve\|{requestId}\|{challenge}\|{número o vacío}` → `POST …/approve` | 1 |
| `reject(activity, request)` | `POST …/reject` firmada | 1 |
| `deviceStatus(activity, account)` | `GET /v1/devices/me` firmada → `ACTIVE` / `REVOKED`; sin llave → `NOT_LINKED` | 1 |
| `unlinkDevice(activity, account)` | `DELETE /v1/devices/me` firmada → borra la llave y la cuenta (también si el servidor responde `NN-SIGNATURE`) | 1 |
| `setPushToken(activity, token)` | `PUT /v1/devices/me/push-token` firmada, por cada cuenta | 1 por cuenta |

Peticiones firmadas: `X-NokNok-Device`, `X-NokNok-Time` (segundos) y `X-NokNok-Signature` = firma de `v1|{MÉTODO}|{ruta?query}|{time}|{base64url(sha256(cuerpo))}`.

## 3. Qué falta y de qué depende
| Falta | Depende de | Nota |
|---|---|---|
| Probar la fase 2 de punta a punta | **Llave privada del cliente QA-POSTMAN** (para el `userToken`) y el celular conectado | Web de prueba ([`../web_prueba/`](../web_prueba/README.md)) y app demo (`:app`) listas; casos en [`../pruebas/2026-12-15_fase2_android.md`](../pruebas/2026-12-15_fase2_android.md). En QA el cliente no exige atestación (modo B). El modo A sí la exige |
| Peso del AAR | — | `material-icons-extended` (~40 MB de dex en debug) y el modelo de ML Kit incluido (3–6 MB por ABI): usar íconos propios y `play-services-mlkit-barcode-scanning` |
| **T1** | Eduardo | Con la llave actual, todo lo firmado pide biometría y una Activity: aprobar = 2 huellas (contexto + aprobar); el push token no se renueva en segundo plano. Si se decide otra llave, `deviceStatus` y `setPushToken` dejan de pedir la Activity |
| ~~Push real~~ (**probada el 15/12/2026**) | Resuelto: Eduardo configuró la cuenta de servicio de journey-comercial en QA-POSTMAN | La demo ya recibe la push: `DemoMessagingService` (notificación → MainActivity → `NokNokPushContract`), token de FCM al abrir, permiso de notificaciones. El SDK no depende de Firebase |
| `deviceId` en el push | Eduardo | El OpenAPI y la colección solo mencionan `requestId`; sin `deviceId`, con varias cuentas no se sabe qué llave usar (hoy se usa la única cuenta) |
| Probar la fase 1 completa | Llave del cliente y **un cliente de QA con dominio propio** (rpId) que publique el `assetlinks.json` con el SHA-256 de la demo y tenga la app registrada | `login/options` y la hoja de Credential Manager ya probadas en el celular; QA-POSTMAN usa `qa-postman.noknok.mx`, donde Android no deja crear passkeys |
| HTTP sin TLS en QA | — | La demo debe permitir `http://` solo en debug (`network_security_config`); el SDK no se toca |
| Ver ¿Vincular cuenta? y ¿Eres tú? en el celular | Que el servidor acepte el vínculo (`NN-ATTESTATION`) o un cliente `AUTHENTICATOR` para el modo A | Escanear, resultado de error y cancelar ya probados |
| Publicación Maven | URL y credenciales de GitLab; `groupId` | `maven-publish` del AAR |
| Compose 1.13 | Plataforma `android-37.1` | Subir `composeBom` a `2026.12.00` |

## 4. Configuración del proyecto
- `minSdk 28` (librería y demo), `compileSdk 37`, Java 17, AGP 9.4.1, Kotlin 2.5.0 (plugins compose y serialization).
- Librerías en `gradle/libs.versions.toml` (tabla en [`README.md`](README.md) §2). Todas `implementation`.
- `resourcePrefix = "nn_"`, `consumer-rules.pro` (conserva `NokNok`, `api.**` y los serializadores de `data.remote.dto.**`).
- Manifiesto de la librería: `INTERNET`, `USE_BIOMETRIC`, `CAMERA` (con `uses-feature` no obligatorio).
- Las funciones con biometría reciben `FragmentActivity` (lo exige `BiometricPrompt`); cualquier `AppCompatActivity` sirve.

## 5. Pendientes con el backend (Eduardo)
Revisado contra QA el 15/12/2026 por la tarde, simulando un celular desde la Mac (`sdk.diag2/3@example.com`, borrados al final).

| # | Punto | Estado | Evidencia |
|---|---|---|---|
| 1 | Estado tras la baja del usuario | **Resuelto** | `GET /v1/devices/me` → `404 NN-DEVICE-UNKNOWN` ("Este celular ya no está vinculado"). El SDK lo traduce a `REVOKED` y borra la llave y la cuenta; `unlinkDevice` también lo da por desvinculado |
| 2 | Cierre del socket tras `APPROVED` | **Resuelto** | El servidor cierra con **1000** |
| 3 | Ubicación del "¿Eres tú?" | **Resuelto** | `location` = "El Espino Peralta, México". Detalle menor: `ip` sale `::ffff:x` (IPv4 mapeada a IPv6) en vez de `189.137.24.x` |
| 4 | Nombre del celular | **Resuelto** | "Diag · App TestFido2Bank" |
| — | Reloj desfasado (nuevo) | **Resuelto** | `401 NN-TIME` con `serverTime`. El SDK guarda el desfase y lo aplica a las siguientes firmas (sin reintentar solo) |
| — | `deviceId` en la push y `appId` no registrado | **Resuelto** | La push trae `[clientId, type, deviceId, requestId]`; `appId` no registrado → `403 NN-PLATFORM` |
| 5 | **T1**: aprobar pide dos huellas y el push token no se renueva en segundo plano | **Pendiente (decisión)** | El contrato no cambió: `GET /v1/auth/requests/{id}` sigue pidiendo firma del celular. Bloquea fijar la API pública (funciones que reciben la Activity) |
| 6 | Formato de la IP en el "¿Eres tú?" | **Pendiente (menor)** | Mostrar `189.137.24.x`, no `::ffff:x` |
| 8 | Solicitud cancelada responde `409 NN-USED` "Ya se usó" | **Pendiente (menor)** | Debería decir que se canceló (`410 NN-CANCELED` o `NN-EXPIRED` con ese mensaje) |
| 7 | Cliente de QA en modo A (`AUTHENTICATOR`) | **Pendiente (pedir)** | Para probar vincular por QR, atestación obligatoria, multicuenta y push del canal Nok Nok (ver `../pruebas/README.md`) |


# Móvil · guía de construcción (Android)

> 14/12/2026 · Cómo se construye el **SDK Android de Nok Nok**, la **app Nok Nok Authenticator** y las **apps de los clientes demo**. iOS (Luis Vega) sigue la misma estructura y los mismos nombres en Swift.
> **Avance y pasos para integrar el API:** [`avance_sdk_android.md`](avance_sdk_android.md).
> Qué hace cada funcionalidad: HU F1, C1, C3, M1, F3, F4 y M2 (`../../product_definition/hu/`). Endpoints: [`../API/README.md`](../API/README.md). Flujos: [`flujos.md`](flujos.md). Pantallas: [`pantallas_ux.md`](pantallas_ux.md).

## 1. Referencias
| Tomamos de | Qué |
|---|---|
| **SDK PAN** (`Android/proyecto-pan`) | Librería + app demo, capas `presentation/domain/data`, DI manual sin Dagger, MVVM, dependencias `implementation`, prefijo de recursos, publicación Maven con sufijo por ambiente |
| **Credix** (`Android/app_credix_android`) | La organización por capas y casos de uso, version catalog. *Es una app con Hilt: el DI no se copia* |
| **Prototipo KMP** (`multiplatform/proyecto_nok_nok`, `Feature/LoginQR`) | La UX: tema, colores, Poppins, componentes, patrón `Route(vm) + Pantalla(state, onAction)`, `BaseViewModel` con `StateFlow`; lector QR, Credential Manager, FCM, verificación de la firma del QR |

**No copiar del PAN:** publicar el AAR de debug, `consumer-rules.pro` vacío, API key dentro del AAR, hosts de DEV en release, caer a preferencias sin cifrar.

## 2. Decisiones de arquitectura
| Tema | Decisión | Por qué |
|---|---|---|
| Patrón | **MVVM** + casos de uso, `StateFlow` (como el `NOK_BaseViewModel` del KMP) | Lo pide el SDK; `StateFlow` evita el `SingleLiveEvent` |
| Inyección | **Manual**, sin Dagger/Hilt/Koin: un `object ServiceLocator` interno con `lazy`, reemplazable en pruebas (como `NOK_AppModule` del KMP) | Si la app del cliente usa Dagger o Hilt, exigiría la misma versión |
| Módulos | **Dos, como el SDK PAN:** `:sdkfido2bank` (la librería, con sus pantallas en el paquete `presentation`) y `:app` (demo) | Es lo más simple. Si un cliente llegara a pedir el SDK sin Compose, las pantallas se separan en otro módulo sin tocar el núcleo, porque viven en su propio paquete |
| UI | **Jetpack Compose** con el tema y los componentes del KMP, portados a Android | Es la UX que ya maneja Nok Nok |
| Red | **Ktor** con el motor de Android + kotlinx.serialization (como el prototipo KMP), todo `implementation` | Se reutiliza el código del KMP y no se trae OkHttp, que la app del cliente puede tener en otra versión |
| API pública | Funciones `suspend` que regresan `NokNokResult` (éxito o error `NN-…`) | Mismos nombres que el SDK web e iOS |
| Datos locales | Cuentas vinculadas (`clientId`, `deviceId`, correo enmascarado, alias de la llave) en `SharedPreferences` **normales**; la llave privada en **AndroidKeyStore** | Nada de eso es secreto: lo que protege es la llave no exportable. Evita `EncryptedSharedPreferences` (deprecada y con el fallo `AEADBadTagException` al reinstalar) |
| Configuración | `NokNok.init(context, clientId, apiUrl)`; **sin API key ni hosts en `BuildConfig`** | El `clientId` es público; el `apiUrl` lo pone el integrador por ambiente |
| Versiones | `minSdk 28` (Android 9, desde donde existen las passkeys; decisión de Alberto 14/12), `compileSdk 37`, Java 17, AGP 9.4.1, Kotlin 2.5.0 | El SDK es de passkeys: debajo de Android 9 no tiene uso |

## 3. Estructura del repo (`Android/sdk_fido2bank_android`, rama `Dev`)
```
settings.gradle.kts            :sdkfido2bank, :app
gradle/libs.versions.toml
sdkfido2bank/                  la librería      (namespace mx.com.iqsec.sdkfido2bank)
  src/main/java/mx/com/iqsec/sdkfido2bank/
    NokNok.kt                  único punto de entrada público
    api/                       modelos públicos: NokNokResult, Method, Credential, Account, AuthRequest, LinkRequest
    domain/                    casos de uso (Enroll, Login, ListCredentials, RegisterDevice, Approve…) e interfaces
    data/                      remote (Ktor, DTOs), repository/Impl, mappers, AccountStore
    platform/                  PasskeyManager (Credential Manager), DeviceKeyManager (Keystore + BiometricPrompt),
                               QrVerifier (firma ECDSA del QR), DeviceInfo
    presentation/              pantallas opcionales en Compose
      theme/                   NN_Theme, colores, Poppins (del KMP)
      components/              NN_Button, NN_Dialogs, NN_Header, NN_QrScanner (CameraX + ML Kit)
      screens/                 Scanner, VincularCuenta, EresTu, Resultado
      contracts/               ActivityResultContract para lanzar las pantallas desde cualquier app
    di/ServiceLocator.kt       interno
  consumer-rules.pro           reglas para los modelos públicos
app/                           demo (mx.com.iqsec.testfido2bank); al final consume el AAR publicado, como launchsdk del PAN
```
- `resourcePrefix = "nn_"` en la librería; `android.nonTransitiveRClass=true`.
- Logs solo en debug y sin tokens, challenges ni firmas.
- Biometría: `androidx.biometric` (requiere `FragmentActivity`; las funciones que la usan reciben la Activity).

### Librerías (versión estable más reciente al 14/12/2026; las mismas que el prototipo KMP)
| Para qué | Librería | Versión |
|---|---|---|
| UI | Compose BOM · Material3 · iconos · activity-compose · lifecycle-viewmodel/runtime-compose · navigation-compose | BOM 2026.09.00 (Compose 1.12.1) · 1.13.0 · 2.11.1 · 2.10.2 |
| Red | Ktor (core, android, content-negotiation, kotlinx-json, logging) · kotlinx-serialization-json · coroutines | 3.6.2 · 1.13.0 · 1.11.0 |
| Passkeys | androidx.credentials + play-services-auth | 1.6.0 |
| Llave del celular | androidx.biometric | 1.4.0 |
| Lector QR | CameraX (camera2, lifecycle, view) · ML Kit barcode-scanning | 1.7.0 · 17.3.0 |

El BOM de Compose 2026.11 o posterior (Compose 1.13) exige `compileSdk 37.1`, que no está instalado. Se sube cuando se instale esa plataforma desde Android Studio.

## 4. API pública (`NokNok`)
Mismos nombres que en las HU, el SDK web e iOS.

| Función | Fase | HU | Necesita Activity |
|---|---|---|---|
| `init(context, clientId, apiUrl)` | 1 | F1 | — |
| `isSupported()` → `{ passkey, securityKey }` | 1 | F1 | — |
| `enroll(activity, userToken, PASSKEY \| SECURITY_KEY)` → resultado (JWT) | 1 | F1 | Sí (Credential Manager) |
| `login(activity, email, PASSKEY \| SECURITY_KEY, nonce)` → resultado | 1 | C1 | Sí |
| `list(userToken)` · `remove(userToken, id)` · `deleteUser(userToken)` | 1 | C3 | — |
| `registerDevice(activity, userToken)` → resultado `DEVICE_LINKED` | 2 | M1-B | Sí (biometría) |
| `linkFromQr(text)` → `LinkRequest` · `confirmLink(activity, request)` | 2 | M1-A | `confirmLink` sí |
| `accounts()` · `deviceStatus(account)` · `unlinkDevice(account)` · `setPushToken(token)` | 2 | M1, C3, F4 | — |
| `scanLoginQr(text)` / `handlePush(data)` → `AuthRequest` | 2 | F3, F4 | — |
| `approve(activity, request, matchNumber?)` · `reject(request)` | 2 | F3, F4 | `approve` sí |

```kotlin
sealed interface NokNokResult<out T> {
    data class Success<T>(val value: T) : NokNokResult<T>
    data class Error(val code: String, val message: String) : NokNokResult<Nothing> // NN-TOKEN, NN-FIDO, NN-CANCELED…
}
```
- El SDK **no trae Firebase**: la app recibe la push en su `FirebaseMessagingService` y llama `handlePush(data)` y `setPushToken(token)`.
- El paquete `presentation` agrega contratos para lanzar las pantallas: escanear QR (vincular o login) y "¿Eres tú?" desde una push.

## 5. Las tres apps Android
| App | Repo | Consume | Qué es |
|---|---|---|---|
| **Demo del SDK** | `sdk_fido2bank_android/app` | AAR publicado | Botones para cada función; la usa quien desarrolla el SDK |
| **Nok Nok Authenticator** | `Android/app_authenticator_android` | El SDK (funciones + pantallas) | App multicuenta para clientes sin app (cliente C), con Firebase de Nok Nok (HU-M2) |
| **Clientes demo A y B** | `Android/app_clientes_demo_android` | El SDK | *Flavors* `clienteA` (Fido2Bank: passkey + aprobar la web) y `clienteB` (FidoShop: solo passkey), con su login tradicional contra el backend demo |

Las tres usan la misma estructura MVVM y el mismo tema. `allowBackup="false"` en las tres (el SDK lo documenta para la app del cliente).

## 6. Publicación
- `maven-publish` del **AAR de release** al registro Maven de GitLab (`172.21.151.12`), con POM generado por Gradle (no a mano).
- Versión `SDK_VERSION` + sufijo por ambiente como el PAN (`-SNAPSHOT`, `-dev`, `-qa`, sin sufijo); URL y credenciales en `local-env.properties`, fuera de git.
- `groupId` / `artifactId`: **pendiente** (decisión opcional de nombres). Propuesta, siguiendo el namespace: `mx.com.iqsec.sdkfido2bank:sdk`.

## 7. Orden de trabajo (Alberto, según el plan)
| Hito | Qué se hace en Android | Contra qué |
|---|---|---|
| **Ahora (antes de H0)** | Proyecto con los 2 módulos (ya creado), version catalog, `ServiceLocator`, `NokNokResult`, interfaz pública completa con implementaciones vacías, tema y componentes portados del KMP, publicación al registro | Nada externo |
| **H1** | `enroll` y `login` con Credential Manager (passkey y llave NFC/USB) · `DeviceKeyManager` (llave en Keystore con biometría o PIN) | Mock del OpenAPI de la fase 1 |
| **H2** | `list`, `remove`, `deleteUser` · apps de clientes A y B con passkey y llave · esqueleto de la authenticator (cuentas, ajustes) | API real en QA |
| **H3** | `registerDevice`, `linkFromQr`, `confirmLink`, `accounts` · authenticator: agregar cuenta · app A: vincular | API real + socket |
| **H4** | `scanLoginQr`, `handlePush`, `approve`, `reject`, `setPushToken` · authenticator: "¿Eres tú?" e historial · Firebase | API real + push |
| **H5** | Prueba interna en Google Play · guía de integración | — |

## 8. Lo que hay que resolver antes de cada etapa
| Antes de | Qué | Quién |
|---|---|---|
| H1 | OpenAPI de la fase 1 y su mock (criterio de H0) | Eduardo |
| H1 (llave del celular) | **T1:** si la llave pide biometría en cada uso, la renovación del push token (en segundo plano) no puede firmarse, y aprobar costaría dos huellas. Define si el `DeviceKeyManager` maneja una o dos llaves por cuenta | Eduardo |
| H2 (passkey en apps) | `assetlinks.json` en `fido2bank` y `fidoshop` con el SHA-256 de debug y release de las apps; registrar las apps en el panel | René · Eduardo |
| H3 | Proyecto Firebase "Nok Nok" y "Clientes demo" | Alberto |

# App KMP · cambios para escanear el QR

Repo: `~/Documents/GitHub/multiplatform/proyecto_nok_nok/nok_nok`, rama `Feature/LoginQR`. **Sin commit.**

## Archivos nuevos (`composeApp/src/…`)
| Archivo | Qué hace |
|---|---|
| `commonMain/.../data/dto/DeviceLinkDTO.kt` | DTO de ServerPublicKeys y ConfirmLink |
| `commonMain/.../data/datasource/remote/EnlaceRemoteDataSourceImpl.kt` | Llamadas a los dos servicios |
| `commonMain/.../data/repository/Impl/EnlaceRepositoryImpl.kt` | Guarda las llaves en memoria; los errores en texto plano se usan como mensaje |
| `commonMain/.../domain/model/EnlaceModels.kt` | QR, datos cifrados, llaves, sobre y dispositivo enlazado |
| `commonMain/.../domain/platform/EnlaceCrypto.kt` | Interfaz de firma y cifrado |
| `commonMain/.../domain/repository/EnlaceRepository.kt` | Contrato del repositorio |
| `commonMain/.../domain/usecase/enlace/EnlazarDispositivo_UseCase.kt` | Flujo completo: leer QR, verificar, cifrar y confirmar |
| `commonMain/.../enlace/NOK_EnlaceCrypto.kt` | `expect class` |
| `commonMain/.../presentation/components/NOK_QrScanner.kt` | `expect` del lector |
| `commonMain/.../presentation/screens/enlace/NOK_SEscanearQr.kt` y `NOK_VMEscanearQr.kt` | Pantalla y ViewModel |
| `androidMain/.../enlace/NOK_EnlaceCrypto.android.kt` | ECDSA + ECIES con java.security (minSdk 24) |
| `androidMain/.../presentation/components/NOK_QrScanner.android.kt` | CameraX + ML Kit, con permiso de cámara |
| `iosMain/.../enlace/NOK_EnlaceCrypto.ios.kt`, `iosMain/.../presentation/components/NOK_QrScanner.ios.kt` | Stubs: "no disponible" |
| `commonTest/.../domain/EnlazarDispositivoTest.kt` | 5 pruebas del caso de uso |
| `androidUnitTest/.../enlace/NOK_EnlaceCryptoTest.kt` | Interoperabilidad con vectores de Python |

### Firebase (02/12)
| Archivo | Qué hace |
|---|---|
| `composeApp/google-services.json` | Lo agregó Alberto (proyecto journey-comercial, paquete `mx.com.iqsec.nok_nok`) |
| `commonMain/.../domain/platform/PushTokenProvider.kt`, `commonMain/.../push/NOK_PushManager.kt` | Interfaz y `expect` del token FCM |
| `androidMain/.../push/NOK_PushManager.android.kt` | Token en memoria: `precargar()` al iniciar y `actualizar()` desde `onNewToken`. Si aún no hay token, lo pide con timeout de 10 s; null si falla |
| `androidMain/.../push/NOK_FirebaseMessagingService.kt` | Muestra el push con la app abierta; `onNewToken` actualiza el token en memoria (al backend aún no) |
| `androidMain/.../push/NOK_Notificaciones.kt` | Canal `nok_enlace` y notificación local |
| `commonMain/.../presentation/components/NOK_PermisoNotificaciones.kt` + actuals | Pide POST_NOTIFICATIONS (Android 13+) al entrar al Home |
| `iosMain/.../push/NOK_PushManager.ios.kt` | Regresa null (pendiente) |

Cambios en archivos existentes:
- `libs.versions.toml`: `firebase-bom 34.7.0`, `google-services 4.4.4` (las que ya usa el equipo), `firebase-messaging` y `kotlinx-coroutines-play-services`.
- `build.gradle.kts` raíz y de composeApp: plugin `com.google.gms.google-services` y dependencias en androidMain.
- `AndroidManifest.xml`: permiso POST_NOTIFICATIONS, servicio FCM y canal por defecto.
- `MainActivity`: crea el canal y precarga el token FCM al arrancar.
- `DatosEnlaceModel`: `pushToken` opcional. `EnlazarDispositivo_UseCase` recibe un `PushTokenProvider`. Se agregó una prueba "sin token no se manda el campo".

## Archivos modificados
- `build.gradle.kts`: `libs.mlkit.barcode` en androidMain (ya estaba en el catálogo de versiones).
- `NOK_Constants` / `TypeService`: endpoints y tipos de DeviceLink.
- `DeviceInfoProvider` + actuals: `modelo`, `marca`, `osVersion`. También se actualizó `FakeDeviceInfo`.
- `NOK_AppModule`: repositorio, crypto y `enlazarDispositivo()`.
- `NOK_Routes` / `NOK_NavGraph`: ruta `enlace/escanear_qr`.
- `NOK_SHome` / `NOK_VMHome`: tarjeta "Escanear código QR" y evento `NavegarEscanearQr`.
- `strings.xml`: textos `home_escanear_qr*` y `qr_*`. Desde el 02/12 dicen "Iniciar sesión en la web" / "Sesión iniciada en la web" (el objetivo es el login web sin contraseña).

### Correr iOS sin Xcode (02/12)
| Archivo | Qué hace |
|---|---|
| `iosApp/scripts/correr_ios.sh` | Detecta el iPhone, `pod install` si hace falta, `xcodebuild`, instala con `devicectl` y abre con consola (logs `NOK_*`). `--solo-abrir` para no compilar |
| `Documentation/Correr_iOS_sin_Xcode.md` | Manual: requisitos, terminal, Android Studio (Shell Script o "iOS Application" del plugin KMP) y problemas comunes |

### iOS: lector y cifrado (02/12)
| Archivo | Qué hace |
|---|---|
| `iosMain/.../presentation/components/NOK_QrScanner.ios.kt` | AVCaptureSession + AVCaptureMetadataOutput (QR) en `UIKitView`. Pide permiso; si se negó, el botón abre Ajustes. Entrega el QR una vez (igual que Android) |
| `iosMain/.../enlace/EnlaceCryptoBridge.kt` | Interfaz que implementa Swift + `registerEnlaceCryptoBridge` |
| `iosMain/.../enlace/NOK_EnlaceCrypto.ios.kt` | Delega en el bridge; error si no está registrado |
| `iosApp/iosApp/iOSSdkBridge.swift` | `IOSEnlaceCrypto` (CryptoKit: ECDSA, ECDH, HKDF, AES-GCM) y registro en `registerBridge()` |
| `iosApp/iosApp/Info.plist` | Texto del permiso de cámara: ahora menciona el QR de inicio de sesión |
| `commonMain/.../data/util/NOK_ErrorExt.kt` | Quita las comillas de los errores que llegan como cadena JSON |

### iOS: Firebase (02/12)
| Archivo | Qué hace |
|---|---|
| `iosApp/iosApp/GoogleService-Info.plist` | Lo agregó Alberto en el target (journey-comercial, app iOS) |
| `iosApp/Podfile` | `pod 'FirebaseMessaging', '~> 12.0'` |
| `iosApp/iosApp/iosApp-Debug.entitlements` / `iosApp.entitlements` | `aps-environment` development / production |
| `iosApp/iosApp/iOSApp.swift` | `AppDelegate`: `FirebaseApp.configure()`, registro de APNs, `MessagingDelegate` → `actualizarTokenPush` (precarga y cambios) y aviso con la app abierta |
| `iosApp/iosApp/iOSSdkBridge.swift` | `IOSPushTokenBridge`: pide el token si aún no llegó; se registra en `registerBridge()` |
| `iosMain/.../push/PushTokenBridge.kt` | Interfaz del bridge, token en memoria, `actualizarTokenPush` |
| `iosMain/.../push/NOK_PushManager.ios.kt` | Token en memoria o lo pide al bridge con timeout de 10 s (igual que Android) |
| `iosMain/.../presentation/components/NOK_PermisoNotificaciones.ios.kt` | Pide el permiso de notificaciones al entrar al Home |
| `iosApp/scripts/correr_ios.sh` | `pod install` cuando cambia el Podfile (checksum) o los Pods no coinciden |
| `iosMain/.../common/platform/NOK_DeviceInfo.ios.kt` | `modelo` = identificador del equipo (`uname`, p. ej. `iPhone13,2`) |

### Ajustes (02/12)
| Archivo | Qué hace |
|---|---|
| `commonMain/.../presentation/components/NOK_OtpInput.kt` | Celdas con tamaño según el ancho disponible (`BoxWithConstraints`): máx. 44 dp (Figma), mín. 32 dp; texto proporcional |
| `commonMain/.../data/network/NOK_KtorService.kt` | En debug registra el body de las respuestas con error (motivo del servidor) con tag `NOK_Http` |
| `iosMain/.../common/platform/NOK_Log.ios.kt` | `NSLog` en lugar de `println`: los logs se ven en el log del sistema aunque la app se abra a mano |
| `iosApp/scripts/correr_ios.sh` | Espera hasta 2 min a que se desbloquee el iPhone antes de abrir la app |

## Estado
| Plataforma | Estado |
|---|---|
| Android | Completo, con Firebase. Compila, APK debug OK, 73 pruebas pasan. Falta probarlo en un equipo físico |
| iOS | Completo, con Firebase: login web por QR OK en el iPhone 12 (iOS 27.2) |

## Cómo probar
1. Correr la web: `cd noknok/loginQR/web && python3 app.py` → http://127.0.0.1:8080
2. Crear una cuenta en la app (o usar una existente) y entrar al Home.
3. En la web, buscar ese correo → Generar QR.
4. En la app, abrir "Escanear código QR" y apuntar al QR. La web debe mostrar `LINKED`.

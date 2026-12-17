# Móvil · pantallas y UX

> La UX es la del prototipo KMP (`multiplatform/proyecto_nok_nok`, rama `Feature/LoginQR`): mismo tema, colores, tipografía y componentes, portados a Jetpack Compose de Android en el paquete `presentation` del SDK. Rutas abreviadas: `CM/` = `composeApp/src/commonMain/kotlin/mx/com/iqsec/nok_nok/`, `AM/` = `.../androidMain/...`.

## 1. Sistema de diseño (se porta tal cual)
| Qué | Origen en el KMP | Valor |
|---|---|---|
| Colores | `CM/ui/theme/NOK_Color.kt` (homologados con Figma) | Primary `#017BE0` · Navy `#2C235C` · PrimaryLight `#1A017BE0` · Background `#F9F9F9` · TextSecondary `#929292` · Gray `#B3B3B3` · Disabled `#D9D9D9` · Error `#DC2626` · Success `#10B981` · Avatar `#FF5900` |
| Tipografía | `CM/ui/theme/NOK_Type.kt` + `composeResources/font/poppins_*.ttf` | Poppins: headlineMedium Bold 28/36 · titleLarge SemiBold 18/24 · titleMedium SemiBold 14/20 · bodyLarge 14/21 · bodySmall 12/16 · labelSmall Medium 10/14 |
| Formas y espacios | Escritos en cada componente | Radio 8 dp (botones, tarjetas, modales) · 16 dp marco de cámara · padding de pantalla 24 dp · modal 32 dp · header 64 dp |
| Tema | `CM/ui/theme/NOK_Theme.kt` | Solo claro (no hay modo oscuro; se mantiene así) |

Al portar: definir `headlineSmall` en la tipografía (el KMP la usa en el escáner y no existe, así que sale sin Poppins) y pasar radios y espacios a constantes.

## 2. Componentes que se reutilizan
| Componente KMP | En el paquete `presentation` del SDK | Uso |
|---|---|---|
| `NOK_Button` (Primary 56 dp, Secondary navy con icono, Text 48 dp) | `NN_Button` | Todas las pantallas |
| `NOK_ModalCard`, `NOK_LoadingDialog`, `NOK_MessageDialog`, `NOK_ConfirmDialog` | `NN_Dialogs` | Carga, éxito, error, confirmar quitar |
| `NOK_HeaderBar`, `NOK_Header` (con ✕) | `NN_Header` | Barra superior; ✕ para salir |
| `NOK_QrScanner` (expect) + `AM/.../NOK_QrScanner.android.kt` | `NN_QrScanner` | Lectores de vínculo y de login |
| `NOK_OptionCard` | `NN_OptionCard` | Los 3 números de coincidencia |
| `NOK_PermisoNotificaciones.android.kt` | `NN_NotificationPermission` | Bienvenida de la authenticator |
| `NOK_AuthLayout` (fondo con manchas azules) | `NN_AuthLayout` | Bienvenida y pantallas de las apps demo |

No se usan: `NOK_OtpInput`, `NOK_Stepper`, `NOK_RegistroLayout` (eran del registro con contraseña y OTP, que se retiró).

Assets: `logo_iqsec`, `bg_blob_*`, `ilus_error`, `ilus_passkey` (PNG) y Material Icons (QrCodeScanner, CheckCircle, Close). Textos en español en `strings.xml` con prefijo `nn_`; se reutilizan los `qr_*` del KMP.

Patrón de cada pantalla (igual que el KMP): `XRoute(vm, callbacks)` con estado y una función sin estado `X(state, onAction)`; ViewModel con `StateFlow<UiState>`, eventos de un solo uso y acciones selladas.

## 3. Pantallas del SDK (el paquete `presentation` del SDK, opcionales)
Las usa la authenticator y cualquier app de cliente que no quiera hacer las suyas.

| Pantalla | Contenido | Viene de |
|---|---|---|
| **Escanear QR** | Título, instrucciones, marco de 280 dp con borde azul, ✕ · permiso de cámara (si se negó, botón a Ajustes) | `CM/.../enlace/NOK_SEscanearQr.kt` |
| **¿Vincular cuenta?** | Logo y nombre del cliente, correo enmascarado, "Vincular" (Primary) / "Cancelar" (Text) → biometría | Nueva, con `NN_ModalCard` |
| **¿Eres tú?** | Cliente, navegador, SO, ubicación aproximada y hora · QR: "Aprobar" (Primary) / "Rechazar" (Text) · push: 3 `NN_OptionCard` con números y "Rechazar" | Nueva |
| **Resultado** | Check verde "Celular vinculado" / "Sesión iniciada en la web", o `ilus_error` con el mensaje del error, y "Volver" | `NOK_MessageDialog` y la pantalla de éxito del escáner |
| **Carga** | Spinner + "Espera un momento" | `NOK_LoadingDialog` |

## 4. App Nok Nok Authenticator (HU-M2)
| Pantalla | Contenido |
|---|---|
| **Bienvenida** | `NN_AuthLayout`, logo, para qué sirve, permiso de notificaciones; si no hay bloqueo de pantalla, aviso `NN-PLATFORM` |
| **Mis cuentas** | Lista: logo y nombre del cliente, correo enmascarado, fecha de vínculo · vacía: ilustración + "Agregar cuenta" · botón "Iniciar sesión en la web" (icono QR, como la tarjeta del Home del KMP) |
| **Agregar cuenta** | Escanear QR → ¿Vincular cuenta? → biometría → Resultado |
| **Iniciar sesión en la web** | Escanear QR → ¿Eres tú? → biometría → Resultado |
| **¿Eres tú? (desde push)** | Se abre al tocar la notificación |
| **Detalle de cuenta** | Último uso · "Quitar cuenta" con `NN_ConfirmDialog` |
| **Historial** | Aprobaciones y rechazos de 30 días, solo en el celular |
| **Ajustes** | Versión, ayuda, permisos (cámara, notificaciones) |

Navegación: una sola Activity con Navigation Compose (como el KMP). Inicio en **Bienvenida** la primera vez y en **Mis cuentas** después.

## 5. Apps de clientes demo (`app_clientes_demo_android`)
Sin Figma: los colores del prototipo Fido2Bank (DEC-36). B (FidoShop) cambia solo el color principal y el logo.

| Pantalla | A · Fido2Bank | B · FidoShop |
|---|---|---|
| **Login** | Correo + contraseña (login tradicional del backend demo) y, debajo, "Entrar con passkey" / "Entrar con llave de seguridad" | Igual |
| **Inicio** | Saludo, tarjeta "Seguridad" y tarjeta "Aprobar accesos a la web" | Saludo y tarjeta "Seguridad" |
| **Seguridad** | Lista de métodos (C3) con "Quitar" · "Habilitar passkey" · "Registrar llave de seguridad" | Igual |
| **Aprobar accesos a la web** | "Usar este celular para aprobar" → biometría (M1-B) · estado del celular · lector de QR para F3 · las push abren "¿Eres tú?" | — |

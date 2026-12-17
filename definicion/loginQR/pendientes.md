# Pendientes · Login / enlace por QR

> 🔒 **Cerrado el 10/12/2026.** Lo abierto de esta lista pasa a Asana (épica E0 · Prototipo, ver `../product_definition/plan_de_trabajo/asana_propuesta.md`). Se conserva como historial.


Actualizado: 02/12/2026 (Firebase)

## App (KMP, rama `Feature/LoginQR`)
- [x] Sección "Escanear código QR" en el Home
- [x] Pantalla de escaneo: cámara, procesando, enlazado y errores
- [x] Android: lector CameraX + ML Kit y cifrado (validado con vectores de Python)
- [x] Pruebas unitarias del caso de uso y del cifrado
- [x] Firebase en Android (`google-services.json` de journey-comercial): token FCM opcional en el payload, `NOK_FirebaseMessagingService`, canal `nok_enlace` y permiso POST_NOTIFICATIONS en el Home
- [x] Precargar el token FCM al iniciar la app (`NOK_PushManager.precargar()` en MainActivity) y actualizarlo en `onNewToken`
- [x] **Probar en un equipo físico contra QA** de punta a punta con la web: enlace OK el 02/12 (OnePlus, Android 13)
- [ ] El push "Dispositivo enlazado" no llega (sin "Push recibido" en el log con la app abierta). Pendiente del backend: proyecto Firebase
- [x] iOS: Firebase (GoogleService-Info.plist, pod FirebaseMessaging, `aps-environment`, token en `NOK_PushManager.ios` vía `PushTokenBridge`)
- [x] iOS: ConfirmLink con token FCM en el iPhone → 200 / LINKED (02/12)
- [ ] Probar en el iPhone que el modelo llegue como `iPhone13,2` (cambio compilado, sin reinstalar)
- [x] OTP ajustado: se ven las 6 celdas en el iPhone 12 (02/12)
- [ ] Probar el OTP ajustado en el OnePlus
- [ ] Subir la llave APNs (.p8) a la app iOS en Firebase (journey-comercial → Cloud Messaging); sin ella no llegan los push a iPhone
- [ ] A futuro: migrar Firebase iOS de CocoaPods a Swift Package Manager (Firebase ya no publica versiones nuevas en CocoaPods desde oct-2026; la 12.19 instalada sigue funcionando)
- [ ] git: `git rm --cached iosApp/iosApp/google-services.json` (quedó en el índice como `AD`)
- [ ] Avisar al backend cuando cambie el token (`onNewToken`); falta el servicio
- [x] Script y manual para correr iOS desde la terminal / Android Studio sin abrir Xcode (`iosApp/scripts/correr_ios.sh`)
- [x] iOS: pantalla blanca al arrancar. Era la compilación vieja de Xcode (3 nov). Con `correr_ios.sh` y el código actual abre el Login (iPhone 12, iOS 27.2)
- [x] iOS: lector con AVFoundation (Kotlin/Native, `NOK_QrScanner.ios.kt`), con permiso de cámara y Ajustes si se negó
- [x] iOS: cifrado con CryptoKit vía bridge Swift (`IOSEnlaceCrypto` en `iOSSdkBridge.swift`). Firma y cifrado validados contra el backend real
- [x] ~~iOS: ConfirmLink da 400 sin `pushToken`~~ Resuelto con Firebase iOS. Opciones: Firebase iOS (GoogleService-Info.plist + capacidad Push + llave APNs) o que el backend haga el `pushToken` opcional
- [x] Los errores del backend en cadena JSON ya no salen entre comillas en la app (`conMensajeDelServidor`)
- [ ] Guardar `deviceId` (hoy no se persiste nada; la sesión vive en memoria)
- [x] Textos cambiados a "iniciar sesión en la web" en la app (`strings.xml`) y en la web (02/12). El texto del push lo define el backend
- [ ] Commit (lo hace Alberto)

## Reestructura (MVVM + Clean por feature + seguridad)
- [x] Fase 1 · Seguridad (ver `seguridad_fase1.md`)
- [ ] Probar login + QR con el release de Android (R8) y la prueba de vida en release / iOS con ATS
- [ ] ~~Fase 2 · Paquetes por feature en la app KMP~~ **Se cancela (10/12/2026):** móvil pasa a nativo (SDK + apps en Kotlin y Swift); la app KMP queda como puente. La estructura por feature se aplica en los SDK nativos
- [ ] Fase 3 · Sesión segura (token de `LoginMobile` en Keystore/Keychain): **se hace en los SDK nativos**, no en la app KMP
- [ ] Backend: sacar de la app las credenciales de prueba de vida

## Web de pruebas (Python)
- [x] Buscar cuenta por correo, generar QR y escuchar el socket (SSE)
- [x] Probada contra QA hasta el handshake del socket
- [ ] Generar un QR real: hace falta una cuenta en QA (el correo de Alberto no tiene)

## Para preguntarle al backend
- [ ] **QA cambió de base de datos o la reiniciaron** (02/12 ~17:20): ya no existen `alberto.marin@iqsec.com.mx` ni `jose.marin@live.com`. Confirmar con Eduardo y crear una cuenta nueva para correr `diagnostico/diagnostico_fido2.py`
- [ ] Seguridad backend: los 500 regresan detalles de la BD (tabla, constraint, código PostgreSQL); manejar las excepciones y no exponerlas
- [ ] **Login web con QR:** `ConfirmLink` debe validar que el teléfono es de la cuenta del QR (firma con passkey o token de sesión). Hoy cualquier teléfono con la app aprueba. Dato: `LoginMobile` ya regresa un `token`; ConfirmLink podría recibirlo.
- [x] ~~Origen de Android en `Origins`~~ Ya lo agregaron; probado en el OnePlus el 02/12: el origen pasa
- [x] ~~El appsettings con el origen de iOS no estaba aplicado~~ Ya aplicado (02/12 17:30, verificado con el script)
- [ ] **Urgente — lo único que falta para passkey en Android e iOS:** `PassKey:Domain` = `investigacion.iqsec.com.mx` (hoy `localhost`). Verificar después con `diagnostico/diagnostico_fido2.py`. `RegisterPassKey` en Android da 500 "RPID hash does not match". No se resuelve en la app (Android exige el dominio de `assetlinks.json`)
- [x] ~~Agregar `https://investigacion.iqsec.com.mx` (sin puerto) a `Origins`~~ Hecho (verificado con el script)
- [ ] (histórico) agregar `https://investigacion.iqsec.com.mx` (**sin puerto**) a `Origins`: es el origen de iOS. Hoy solo está `…:8013` y `RegisterPassKey` da 500 en el iPhone (la app y Face ID funcionan)
- [ ] (histórico) `RegisterPassKey` respondía 500 porque faltaba el origen `android:apk-key-hash:oi2nTyuIgDIjH9HGHuGh-30EcNUlsaeRKAtRjN0gWTA` en `Origins` (hoy solo tiene localhost:3443 e investigacion:8013). Es el mismo hash de `assetlinks.json`; probablemente se perdió en un redespliegue. Mientras tanto, en las pruebas del QR se omite la passkey.
- [ ] **¿Con qué proyecto Firebase manda el push el socket?** (Confirmado el 02/12: el push no llega) La app usa journey-comercial y Eduardo mencionó demollaveesttal. Tienen que ser el mismo, o el backend debe cargar las credenciales de journey-comercial.
- [ ] ¿Qué credencial usa la app después de enlazar? ConfirmLink no regresa token.
- [ ] Servicios de desenlazar y listar dispositivos.
- [ ] ¿Cuántos dispositivos por usuario? ¿Uno nuevo reemplaza al anterior?
- [ ] ~~Confirmar que ConfirmLink acepta el payload sin `pushToken`~~ **Confirmado que NO lo acepta** (400). Pedir que sea opcional o, si es obligatorio, integrar Firebase iOS.

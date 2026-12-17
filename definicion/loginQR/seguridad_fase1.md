# Fase 1 · Seguridad (02/12/2026)

Parte del plan de reestructura (MVVM + Clean por feature + desarrollo seguro). Alberto eligió **paquetes por feature** (no módulos Gradle) y empezar por seguridad.

## Hallazgos y qué se hizo
| Plataforma | Hallazgo | Riesgo | Estado |
|---|---|---|---|
| Ambas | Ktor con `LogLevel.BODY` siempre (contraseñas, tokens, datos cifrados en logcat/consola) | Alto | ✅ Logging HTTP solo en debug, nivel `INFO` (sin body), `Authorization` sanitizado |
| Ambas | `NOK_Log` escribía también en release | Medio | ✅ `NOK_BuildInfo.esDebug` (Android `BuildConfig.DEBUG`, iOS `Platform.isDebugBinary`); en release no escribe |
| Ambas | Logs con ubicación exacta, JSON de passkey y opciones del servidor | Medio | ✅ Solo se registra que pasó (y la precisión o el tamaño), no el contenido |
| iOS | `NSLog` en release (config de prueba de vida, errores de passkey/push) | Medio | ✅ `nokLog()` solo en `#if DEBUG` |
| iOS | `NSAllowsArbitraryLoads = true` (ATS apagado) | Alto | ✅ Quitado: todo es HTTPS (API, Firebase, prueba de vida). **Probar la prueba de vida en iOS** |
| Android | `allowBackup="true"` | Medio | ✅ `false` + `backup_rules.xml` + `data_extraction_rules.xml` (sin nube ni transferencia entre equipos) |
| Android | Sin `network_security_config` | Medio | ✅ Solo HTTPS y CAs del sistema; en debug también CAs del usuario (proxy) |
| Android | Release sin R8 | Medio | ✅ `isMinifyEnabled` + `isShrinkResources` + `proguard-rules.pro` (serialization, SDK de prueba de vida, TFLite/ONNX). APK 83 MB vs 108 MB |
| Ambas | Credenciales de prueba de vida en la app (BuildConfig / Info.plist) | Alto | ⏳ Necesita backend (que la app no las tenga). No se tocó |
| Ambas | El `token` de `LoginMobile` se descarta | Medio | ⏳ Fase 3: guardarlo en Keystore/Keychain |

## Verificación
- Debug: 73 pruebas OK, APK debug y Kotlin iOS compilan.
- Release Android: compila con R8; firmado con la llave de debug e instalado en el OnePlus: **arranca sin crash, sin logs `NOK_*` ni de Ktor**, banderas sin `ALLOW_BACKUP` ni `DEBUGGABLE`.
- Pendiente: login + QR completos con el release (prueba de R8 en uso real), prueba de vida en Android release y en iOS con ATS.

## Opcionales que no se hicieron (para decidir)
- Certificate pinning (riesgo de dejar la app sin servicio si rota el certificado sin aviso).
- `FLAG_SECURE` en pantallas de contraseña/OTP (bloquea capturas).
- Detección de root/jailbreak.

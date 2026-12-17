# HU-M2 · App Nok Nok Authenticator

| Versión | Fecha | Fase | Piezas | Sustituye |
|---|---|---|---|---|
| 3.0 | 11/12/2026 | 2 · Celular | App Android (Alberto) · app iOS (Luis) · API (Eduardo) | App KMP del prototipo |

## Historias
- **Usuario final:** Como usuario de uno o varios sitios que usan Nok Nok, quiero una sola app donde vincular mis cuentas y aprobar mis inicios de sesión en la web, sin que cada sitio tenga su propia app.
- **Cliente sin app propia:** Como cliente que solo tiene web, quiero que mis usuarios aprueben sus accesos desde el celular sin construir ni publicar una app.

## Decisiones que aplican
DEC-04 push por el canal de Nok Nok · DEC-07 nativas (Kotlin / Swift) · DEC-23 app multicliente construida sobre el SDK móvil · DEC-24 llave del dispositivo.

## Qué es
Una sola app **Nok Nok Authenticator** en Google Play y App Store, **multicliente** (como Google o Microsoft Authenticator). Está construida sobre el **mismo SDK móvil** que usan los clientes (HU-M1, F3, F4): la app es la UI y el SDK hace todo lo demás. Si el SDK funciona en la app, funciona en la app del cliente.

## Pantallas
| Pantalla | Qué hace |
|---|---|
| Bienvenida | Explica para qué sirve; pide permiso de notificaciones; verifica bloqueo de pantalla (`NN-PLATFORM`) |
| Mis cuentas | Lista: logo y nombre del cliente, correo enmascarado, fecha de vínculo. Vacía → "Agregar cuenta" |
| Agregar cuenta | Lector del QR de vínculo (HU-M1, modo A) → "¿Vincular con Banco A · c***@mail.com?" → biometría |
| Iniciar sesión en la web | Lector del QR de login (HU-F3) |
| ¿Eres tú? | Desde push o lector: cliente, navegador, SO, ubicación aproximada, hora · en push, elegir el número que muestra la web (HU-F4) · **Aprobar** (biometría o PIN) / **Rechazar** |
| Detalle de cuenta | Último uso · "Quitar cuenta" (petición firmada; el sitio deja de poder pedir aprobación a este celular) |
| Historial | Aprobaciones y rechazos de los últimos **30 días**, solo en el celular (cliente, navegador, hora, resultado) |
| Ajustes | Versión, ayuda, permisos (cámara, notificaciones) |

## Reglas
- **Una llave del dispositivo por cuenta** (por cliente y usuario); las cuentas no comparten llaves ni identificadores entre clientes.
- Push por el proyecto Firebase/APNs **de Nok Nok**; el mensaje solo trae `requestId` y la app identifica la cuenta.
- **Nombre:** "Nok Nok Authenticator", publicada con la cuenta de desarrollador de IQSEC en Google Play y App Store.
- **Sin bloqueo al abrir la app:** cada aprobación ya pide biometría o PIN.
- **Atestación obligatoria** de la llave del dispositivo (DEC-26).
- El nombre y logo del cliente vienen del API (panel de control), no del QR.
- Nada sensible en logs ni en respaldos (`allowBackup=false`; Keychain `ThisDeviceOnly`).
- Llave pública de Nok Nok fija en la app para verificar QR (y rotación por `GET /v1/keys` firmada).

## Criterios de aceptación
1. Una instalación vincula cuentas de varios clientes y aprueba cada una con su propia llave.
2. Escanear un QR de vínculo o de login de un cliente sin cuenta en la app muestra un mensaje claro y no hace nada.
3. Quitar una cuenta revoca el celular en el API (HU-C3) y borra su llave local.
4. Push en primer y segundo plano abre "¿Eres tú?" de la cuenta correcta.
5. Mismas pantallas y comportamiento en Android e iOS.

## Fuera de alcance
Códigos TOTP · respaldo o traspaso de cuentas a otro celular (se vincula de nuevo, HU-M1) · marca blanca por cliente · bloqueo de la app al abrirla · historial en el servidor.

## Preguntas cerradas (11/12/2026)
1. Nombre y tiendas: "Nok Nok Authenticator" con la cuenta de IQSEC.
2. Bloqueo al abrir: no.
3. Historial: sí, local, 30 días.

## Estado del prototipo
App KMP `nok_nok` con Home → "Iniciar sesión en la web", lector (CameraX/ML Kit, AVFoundation), verificación de firma, ECIES y Firebase (`journey-comercial`). Es de un solo cliente, tiene login con contraseña y no tiene lista de cuentas ni llave del dispositivo.

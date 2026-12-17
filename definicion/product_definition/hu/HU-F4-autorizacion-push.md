# HU-F4 · Entrar a la web aprobando con el celular (push)

> Mismo flujo que HU-F3; cambia el disparador: Nok Nok manda una **notificación push** al celular vinculado (HU-M1) en lugar de mostrar un QR.

| Versión | Fecha | Fase | Piezas | Sustituye |
|---|---|---|---|---|
| 3.0 | 11/12/2026 | 2 · Celular | API + push (Eduardo) · SDK web (René) · SDK Android (Alberto) · SDK iOS (Luis) · app authenticator | v2.1, HU-004 (parte push) |

## Historias
- **Usuario final:** Como usuario con mi celular vinculado, quiero escribir mi correo en la web y aprobar desde una notificación con mi huella, para entrar rápido y detectar accesos que no son míos.
- **Integrador:** Como cliente, quiero llamar `login(email, 'device', nonce, { channel: 'push' })` y recibir el mismo resultado firmado.

## Decisiones que aplican
DEC-04 canal de push · DEC-05 vigencia (push ≥ 60 s) · DEC-15 correo primero · DEC-16 un celular · DEC-20 resultado firmado · DEC-24 llave del dispositivo.

## Precondiciones
- Celular vinculado (HU-M1) con `pushToken` vigente y permiso de notificaciones.
- Canal de push configurado: Nok Nok (app authenticator) o el del cliente (SDK en su app).

## Secuencia
```
Usuario    Sitio + SDK web            API Nok Nok / Socket / Push           Celular                    Backend cliente
 │ correo ─►│ login(email,'device',nonce,{channel:'push'}) ► POST /v1/login/device
 │          │◄─ requestId, expiresAt, ticket │ push {requestId} por el canal del celular ──►│ notificación
 │          │ WS /v1/events ──────►│ PENDING
 │◄ "Te enviamos una notificación… Elige 47 en tu celular" + cuenta regresiva + [Usar código QR]
 │ toca la notificación ─────────────────────────────────────────────────────►│ GET /v1/auth/requests/{id} (firmada)
 │◄──────────────────────────────── "¿Eres tú? Banco A · Chrome · Windows · CDMX" · elige el número: [12] [47] [83] · [Rechazar]
 │ elige 47 + biometría ──────────────────────────────────────────────────────►│ POST …/{id}/approve (firma)
 │          │◄── APPROVED(resultado)│
 │          │ entrega el resultado ──────────────────────────────────────────────────────────────► valida y crea SU sesión
```

## Alcance por pieza

### API, socket y push (Eduardo)
Los endpoints son los de HU-F3 con `channel: PUSH`. Reglas propias:
- **Push primero:** es el canal predeterminado del login con celular; la web siempre muestra "Usar código QR".
- **Número de coincidencia (DEC-29):** `POST /v1/login/device` con `channel: PUSH` regresa `matchNumber` (2 dígitos) que la web muestra; el celular recibe 3 opciones (la correcta y 2 al azar) y el usuario elige la que ve en la web. `approve` lleva el número elegido; si no coincide → `REJECTED` y evento de seguridad.
- Vigencia `push_ttl` del cliente (mín. 60 s).
- **Canal según el celular:** app authenticator → Firebase/APNs de **Nok Nok**; app del cliente → credencial Firebase/APNs **del cliente** (en bóveda, HU-C4).
- **Contenido del push:** solo `requestId`, el `deviceId` (para que el celular sepa con la llave de qué cuenta firmar) y un texto genérico ("Confirma tu inicio de sesión en Banco A"); nada de correo, IP ni ubicación.
- **Anti-fatiga:** máximo 3 push por usuario cada 10 min; una nueva cancela la anterior pendiente.
- Si falla el envío (token inválido), la web recibe `PUSH_FAILED` y ofrece QR.
- Si el correo no tiene celular vinculado, la respuesta es igual (no revela cuentas); la web nunca recibe aprobación y ofrece QR al vencer.
- El `pushToken` se actualiza con `setPushToken` (petición firmada por la llave del dispositivo) cada vez que el sistema lo renueva.

### Datos
`auth_request` (canal `PUSH`, `messageId`, error de envío) · `device.pushToken`, `device.pushChannel`.

### SDK web (René)
Misma función que HU-F3; **`channel: 'push'` es el predeterminado**; `switchTo('qr')` cancela el push y muestra el QR. Emite `matchNumber` para mostrarlo en pantalla. UI opcional con el texto de la HU-004: "Autenticación en curso… Se ha enviado una notificación push a su dispositivo. Si no recibe la notificación, escanee un código QR para continuar."

### SDK Android (Alberto) / SDK iOS (Luis)
| Función | Qué hace |
|---|---|
| `NokNok.handlePush(data)` → `AuthRequest?` | La app le pasa el mensaje; el SDK trae el contexto con una petición firmada |
| `NokNok.setPushToken(token)` | Registra el token nuevo en todas las cuentas del celular (`PUT /v1/devices/{deviceId}/push-token`, HU-M1) |
| `NokNok.approve(request, matchNumber)` / `reject(request)` | Como HU-F3; en push, `request.matchOptions` trae las 3 opciones y `approve` lleva la elegida |

- App del cliente: recibe en su `FirebaseMessagingService` / `AppDelegate` y llama `handlePush`.
- App authenticator: igual, con el proyecto Firebase de Nok Nok.
- Notificación en primer y segundo plano; al tocarla abre "¿Eres tú?".

## Estados
`PENDING` → `APPROVED` | `REJECTED` | `EXPIRED` | `CANCELED`.

## Errores
| Código | Dónde | Mensaje |
|---|---|---|
| `PUSH_FAILED` | Web | "No pudimos enviar la notificación. Usa el código QR" |
| `NN-RATE` | Web | "Ya enviamos varias notificaciones. Espera unos minutos" |
| `NN-EXPIRED` / `NN-USED` / `NN-FIDO` | Celular | Igual que HU-F3 |

## Casos límite
- El usuario no pidió el acceso: **Rechazar** → la web recibe `rejected`; se registra como posible intento ajeno.
- Notificaciones desactivadas o token viejo: el push no llega → la web ofrece QR.
- Se aprueba tras vencer: `NN-EXPIRED`.

## Criterios de aceptación
1. Sin firma de la llave del celular activo de la cuenta no hay aprobación.
2. El push no contiene datos personales ni de la solicitud, solo el `requestId` y el `deviceId`.
3. Funciona con los dos canales (Nok Nok y cliente) en Android e iOS.
4. Límite anti-fatiga aplicado por usuario.
5. Desde la web siempre hay alternativa a QR.
6. Sin elegir el número que muestra la web no se aprueba; un número equivocado rechaza la solicitud.

## Fuera de alcance
Push a varios celulares (DEC-16).

## Preguntas cerradas (11/12/2026)
1. Push primero, con botón "Usar código QR".
2. Número de coincidencia: sí (DEC-29).

## Estado del prototipo
Firebase integrado en Android e iOS (token, permiso, notificación). El socket manda un push informativo con otro proyecto Firebase (no llega). No existen la solicitud ni la aprobación por push.

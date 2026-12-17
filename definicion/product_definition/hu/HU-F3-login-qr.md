# HU-F3 · Entrar a la web aprobando con el celular (QR)

> **Exclusivo de web** (DEC-08): la sesión se inicia en la web y el celular vinculado (HU-M1) solo **aprueba**. HU-F4 es el mismo flujo con push en lugar de QR.

| Versión | Fecha | Fase | Piezas | Sustituye |
|---|---|---|---|---|
| 3.0 | 11/12/2026 | 2 · Celular | API (Eduardo) · SDK web (René) · SDK Android (Alberto) · SDK iOS (Luis) · app authenticator | v2.1, HU-003, HU-004 (parte QR) |

## Historias
- **Usuario final:** Como usuario con mi celular vinculado, quiero escribir mi correo en la web, escanear el QR y aprobar con mi huella, para entrar sin contraseña.
- **Integrador:** Como cliente, quiero llamar `login(email, 'device', nonce)` y recibir el mismo resultado firmado que con passkey, sin implementar sockets ni criptografía.

## Decisiones que aplican
DEC-05 vigencia · DEC-08 solo web · DEC-15 correo primero · DEC-16 un celular · DEC-20 resultado firmado con `nonce` · DEC-24 llave del dispositivo.

## Precondiciones
- El usuario vinculó su celular (HU-M1), con la app authenticator o con la app del cliente.
- La página de login tiene el `nonce` del backend del cliente (como HU-C1).

## Secuencia
```
Usuario    Sitio + SDK web             API Nok Nok / Socket            Celular (authenticator o app con SDK)    Backend cliente
 │ correo ─►│ login(email,'device',nonce,{channel:'qr'})
 │          │ ─────────────────────────► POST /v1/login/device
 │          │◄── requestId, qr, expiresAt, ticket
 │          │ WS /v1/events (ticket) ──►│ PENDING
 │◄── QR + cuenta regresiva             │
 │ escanea con la app ────────────────────────────────────────────►│ verifica la firma del QR
 │          │                           │◄── GET /v1/auth/requests/{id} (firmada con la llave del dispositivo)
 │          │◄── SCANNED ───────────────│── contexto + challenge ─►│
 │◄──────────────────────────────── "¿Eres tú? Banco A · Chrome · Windows · CDMX · 10:42" [Aprobar] [Rechazar]
 │ Aprobar + biometría ───────────────────────────────────────────►│ firma el challenge con la llave del dispositivo
 │          │                           │◄── POST /v1/auth/requests/{id}/approve
 │          │◄── APPROVED(resultado) ───│
 │          │ entrega el resultado ──────────────────────────────────────────────────────────────────► valida firma, aud, exp y nonce
 │◄ entra ─────────────────────────────────────────────────────────────────────────────────────────── crea SU sesión
```

## Alcance por pieza

### API y socket (Eduardo) · compartido con HU-F4
| Endpoint | Quién | Entrada | Salida |
|---|---|---|---|
| `POST /v1/login/device` | SDK web | `clientId`, `email`, `channel` (`QR`/`PUSH`), `nonce` (+ origen, User-Agent, IP) | `requestId`, `qr` (solo QR), `expiresAt`, `ticket` |
| `WS /v1/events?ticket=` | SDK web | `ticket` | `SCANNED`, `APPROVED(resultado)`, `REJECTED`, `EXPIRED`, `CANCELED`, `PUSH_FAILED` |
| `GET /v1/auth/requests/{id}` | Celular | petición firmada (`deviceId`, hora, firma) | contexto (cliente, navegador, SO, ubicación aprox., hora) + `challenge` |
| `POST /v1/auth/requests/{id}/approve` | Celular | `deviceId`, firma sobre `requestId` + `challenge` | `ok` |
| `POST /v1/auth/requests/{id}/reject` | Celular | petición firmada | `ok` |
| `POST /v1/auth/requests/{id}/cancel` | SDK web | `ticket` | `ok` |

Reglas:
- **QR de login:** `v1|qr|{clientId}|{requestId}|{nonce QR}|{exp}` firmado ECDSA P-256 por Nok Nok. No lleva datos del usuario.
- `auth_request`: canal `QR`/`PUSH`, `deviceId` destino, `challenge`, contexto, `nonce` del cliente, vigencia `qr_ttl` (180 s base, mín. 30 s).
- **Correo primero (DEC-15):** si el correo no tiene celular vinculado, la respuesta es la misma que si lo tuviera (no revela cuentas); el QR simplemente nunca se aprueba. Límite por IP y por correo.
- **Aprobar:** la firma debe ser de la llave del **celular activo del usuario de la solicitud**; otro celular → `NN-FIDO`.
- Al aprobar se emite el **mismo resultado firmado que HU-C1**, con `method: DEVICE`, `channel: QR` y el `nonce`, solo al `ticket` de la solicitud.
- El socket no envía nada si el origen del `ticket` no coincide.
- **Sin ECIES (DEC-28):** el QR va firmado por Nok Nok y la aprobación firmada por la llave del dispositivo sobre TLS; el sobre cifrado del prototipo no se migra (Eduardo lo confirma al implementar).

### Datos
`auth_request` · `device.lastUsedAt`.

### SDK web (René)
| Función | Qué hace |
|---|---|
| `NokNok.login(email, 'device', nonce, { channel: 'qr' \| 'push', container? })` → eventos | Pide la solicitud, pinta el QR (si aplica), abre el socket, cuenta regresiva, **regenera el QR al vencer**; resuelve con el resultado firmado o falla con `rejected`/`expired` |
| `cancel()` · `switchTo('qr')` | Cancela, o cambia de push a QR con el mismo correo |

UI opcional: `<noknok-device-login>` con QR, cuenta regresiva y botón Cancelar.

### SDK Android (Alberto) / SDK iOS (Luis)
| Función | Qué hace |
|---|---|
| `NokNok.scanLoginQr(text)` → `AuthRequest` | Verifica la firma del QR con `GET /v1/keys`, elige la cuenta de ese cliente y trae el contexto |
| `NokNok.approve(request)` | Biometría + firma con la llave del dispositivo |
| `NokNok.reject(request)` | Rechaza |

- Lector: CameraX + ML Kit / AVFoundation (del prototipo); permiso de cámara y envío a Ajustes si se negó.
- UI opcional: pantalla "¿Eres tú?" con contexto y botones **Aprobar** / **Rechazar**.

## Estados
`PENDING` → `SCANNED` → `APPROVED` | `REJECTED` | `EXPIRED` | `CANCELED`. Un estado final no cambia.

## Errores
| Código | Dónde | Mensaje |
|---|---|---|
| `NN-QR-INVALID` | Celular | "Este código no es válido" |
| `NN-NO-ACCOUNT` | Celular | "No tienes una cuenta de este sitio en este celular" (la app no tiene cuenta de ese cliente) |
| `NN-FIDO` | Celular | "Este celular no puede aprobar esta cuenta" |
| `NN-EXPIRED` / `NN-USED` | Ambos | "El código venció" / "Ya se usó"; la web genera otro sola |
| `NN-RATE` | Web | "Demasiadas solicitudes" |

## Casos límite
- Escanean con el celular de **otra cuenta**: `NN-FIDO`; la web sigue esperando.
- Escanean una **foto** del QR desde otro lugar: el contexto muestra navegador, ubicación y hora de quien pidió; el usuario rechaza. La vigencia corta lo limita.
- Se pierde el socket: el SDK web reconecta con el mismo `ticket` mientras la solicitud siga abierta.
- Doble aprobación: la segunda recibe `NN-USED`.

## Criterios de aceptación
1. Solo la llave del celular activo de **esa** cuenta aprueba; tocar "Aprobar" sin biometría no basta.
2. La web recibe el mismo resultado firmado que HU-C1 (`method: DEVICE`, `nonce`); sin validación del backend del cliente no hay sesión.
3. El QR vence en `qr_ttl` y la web genera otro sin recargar.
4. El celular muestra cliente, navegador, SO, ubicación aproximada y hora antes de aprobar.
5. Ningún evento del socket llega a otro origen o a otro `ticket`.
6. Mismo comportamiento en Android e iOS, en la app authenticator y en el SDK.

## Fuera de alcance
Login por QR dentro de la app móvil · lectura con la cámara nativa sin app (FIDO *hybrid*) · QR sin vencimiento.

## Preguntas cerradas (11/12/2026)
1. ECIES: se quita (DEC-28), con confirmación de Eduardo al implementar.

## Estado del prototipo
Funciona de punta a punta reutilizando el enlace de dispositivo (`LinkQr`, `ConfirmLink`, ECIES, socket `:8016`) en Android 13 e iOS 27.2. Faltan: solicitud de login propia, firma del celular al aprobar, resultado firmado (hoy `token = deviceId` en `localStorage`) y pantalla "¿Eres tú?".

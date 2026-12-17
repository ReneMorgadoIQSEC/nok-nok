# HU-M1 · Vincular el celular aprobador

| Versión | Fecha | Fase | Piezas | Sustituye |
|---|---|---|---|---|
| 3.0 | 11/12/2026 | 2 · Celular | API (Eduardo) · SDK web (René) · SDK Android (Alberto) · SDK iOS (Luis) · app authenticator | Enlace de dispositivo del prototipo (`LinkQr`, `ConfirmLink`), HU-C2 |

## Historias
- **Usuario final (app authenticator):** Como usuario con sesión en el sitio del cliente, quiero agregar mi celular escaneando un QR con la app Nok Nok, para aprobar después mis inicios de sesión en la web.
- **Usuario final (app del cliente):** Como usuario con sesión en la app del cliente, quiero activar "usar este celular para aprobar mis accesos en la web" sin escanear nada.
- **Integrador:** Como cliente, quiero vincular el celular de mi usuario con una función del SDK (web o móvil) y recibir un resultado firmado que diga qué celular quedó vinculado.

## Decisiones que aplican
DEC-16 un celular aprobador por usuario · DEC-19 `userToken` · DEC-20 resultado firmado · DEC-23 app authenticator + SDK móvil · DEC-24 llave del dispositivo.

## Precondiciones
- El usuario tiene sesión en el sitio o en la app del cliente; su backend firma un `userToken`.
- Celular con bloqueo de pantalla (biometría o PIN) y con hardware seguro (Keystore con StrongBox/TEE · Secure Enclave).
- Modo A: la app Nok Nok Authenticator instalada. Modo B: la app del cliente con el SDK móvil.

## Dos formas de vincular
Cada cliente usa **una sola**, según tenga o no app propia (`mobile_mode` en el panel de control, DEC-23): sin app → app authenticator; con app → SDK.

| | A · App Nok Nok Authenticator | B · SDK en la app del cliente |
|---|---|---|
| Dónde empieza | Sitio del cliente: "Agregar celular" | App del cliente: "Aprobar accesos con este celular" |
| Prueba de que es el usuario | El **QR de un solo uso** que generó el sitio con el `userToken` | El **`userToken`** que la app pide a su backend |
| Quién recibe el resultado | El sitio (por el socket) | La app del cliente (respuesta de la función) |
| Canal de push | Nok Nok (DEC-04) | El del cliente (DEC-04) |

## Secuencia A · por QR con la app authenticator
```
Usuario    Sitio cliente + SDK web          API Nok Nok / Socket            App Nok Nok Authenticator
 │ "Agregar celular"                             │                               │
 │──────────►│ linkDevice(userToken) ──────────► POST /v1/devices/link
 │           │◄── linkId, qr, expiresAt, ticket  │
 │           │ WS /v1/events (ticket) ─────────►│ PENDING
 │◄── QR + cuenta regresiva                      │
 │ escanea ─────────────────────────────────────────────────────────────────────►│ verifica la firma del QR
 │           │                                   │◄── GET /v1/devices/link/{linkId} (secreto del QR)
 │           │◄── evento SCANNED ────────────────│── cliente + correo enmascarado ─►│
 │◄──────────────────────────────────────── "¿Vincular con Banco A · c***@mail.com?" [Vincular]
 │ Vincular + biometría ────────────────────────────────────────────────────────►│ crea la llave del dispositivo
 │           │                                   │◄── POST /v1/devices (linkId, secreto, llave pública,
 │           │                                   │    firma de prueba, pushToken, datos del celular)
 │           │◄── evento LINKED(resultado firmado)│── deviceId ───────────────────►│ guarda la cuenta
 │◄ "Celular vinculado: iPhone 12"               │
```

## Secuencia B · directo con el SDK en la app del cliente
```
App cliente + SDK móvil                  Backend cliente           API Nok Nok
 pide userToken ───────────────────────► firma JWT {email}
 NokNok.registerDevice(userToken) → biometría → crea la llave del dispositivo
 ─────────────────────────────────────────────────────────────────► POST /v1/devices (userToken, llave pública, firma de prueba, pushToken, datos)
 ◄──────────────────────────────────────────── resultado firmado { event: DEVICE_LINKED, id, name }
 entrega el resultado ─────────────────► lo valida (opcional: avisa al usuario)
```

## Alcance por pieza

### API y socket (Eduardo)
| Endpoint | Quién | Entrada | Salida |
|---|---|---|---|
| `POST /v1/devices/link` | SDK web | `userToken` | `linkId`, `qr`, `expiresAt` (`link_ttl`, 120 s base), `ticket` |
| `WS /v1/events?ticket=` | SDK web | `ticket` (un uso, ligado a la solicitud y al origen) | `SCANNED`, `LINKED(resultado)`, `EXPIRED`, `CANCELED` |
| `GET /v1/devices/link/{linkId}` | App authenticator | secreto del QR | nombre y logo del cliente (del panel), correo enmascarado; la app los guarda con la cuenta |
| `POST /v1/devices` | App authenticator / SDK móvil | `linkId` + secreto **o** `userToken`; llave pública EC P-256; firma de prueba; atestación de la llave (DEC-26); `pushToken`; plataforma, modelo, SO, tipo de app | `deviceId`, resultado firmado |
| `POST /v1/devices/link/{linkId}/cancel` | SDK web | `ticket` | `ok` |
| `GET /v1/keys` | Apps | — | llaves públicas de Nok Nok para verificar QR |
| `PUT /v1/devices/{deviceId}/push-token` | SDK móvil | petición firmada por la llave del dispositivo, `pushToken` | `ok` |
| `DELETE /v1/devices/{deviceId}` | SDK móvil | petición firmada por la llave del dispositivo | `ok`; el celular queda `REVOKED` (HU-C3) |
| `GET /v1/devices/{deviceId}` | SDK móvil | petición firmada por la llave del dispositivo | `status` (`ACTIVE` / `REVOKED`) |

Reglas:
- **QR de vínculo:** `v1|link|{clientId}|{linkId}|{secreto}|{exp}` firmado ECDSA P-256 por Nok Nok (formato del prototipo). Un solo uso, vigencia `link_ttl` (120 s base). No lleva el correo.
- **Firma de prueba:** la app firma `linkId` (o el `jti` del `userToken`) con la llave nueva. El API verifica que la llave pública corresponde (prueba de posesión).
- **Un celular aprobador por usuario y cliente (DEC-16):** si ya había uno (cambio de celular), se revoca al completar y se cancelan sus `auth_request` abiertas. El resultado trae `replacedDevice`.
- `POST /v1/devices/link` (QR) solo se acepta si el cliente tiene `mobile_mode = AUTHENTICATOR`; `registerDevice` con `userToken` solo si tiene `mobile_mode = SDK` y la app es una app registrada del cliente.
- El `pushToken` se guarda con el canal: `NOKNOK` (authenticator) o `CLIENTE` (SDK).
- El resultado `DEVICE_LINKED` sale por el socket solo al `ticket` de esa solicitud (A) o en la respuesta (B).

Resultado firmado:
```json
{ "iss": "noknok", "aud": "<clientId>", "sub": "<email>", "event": "DEVICE_LINKED", "method": "DEVICE",
  "credential": { "id": "<deviceId>", "name": "iPhone 12 · Nok Nok Authenticator" },
  "replacedDevice": "<id?>", "jti": "…", "iat": 0, "exp": 0 }
```

### Datos
| Entidad | Campos clave |
|---|---|
| `device` | `deviceId`, `clientId`, `userId`, `publicKey`, plataforma, modelo, SO, tipo de app (`AUTHENTICATOR`/`SDK`), `appId`, `pushToken`, `pushChannel`, `status` (`ACTIVE`/`REVOKED`), `createdAt`, `lastUsedAt` |
| `link_request` | `linkId`, `clientId`, `userId`, secreto (hash), `status` (`PENDING`/`SCANNED`/`LINKED`/`EXPIRED`/`CANCELED`), `expiresAt` |

### Llave del dispositivo (DEC-24) · SDK Android (Alberto) / SDK iOS (Luis)
- **Una llave por cuenta** (por cliente y usuario), EC P-256, **no exportable**:
  - Android: `KeyGenParameterSpec` en AndroidKeyStore (StrongBox si existe), `setUserAuthenticationRequired(true)` y `setUserAuthenticationParameters(0, AUTH_BIOMETRIC_STRONG or AUTH_DEVICE_CREDENTIAL)` (cada uso pide autenticación).
  - iOS: Secure Enclave, `SecAccessControl` con `.privateKeyUsage` + `.userPresence` (biometría o código del equipo).
- **Cada uso de la llave exige biometría o PIN del equipo (DEC-27).**
- **Atestación de la llave (DEC-26):** al vincular, el celular manda la cadena de *Key Attestation* (Android) o el objeto de *App Attest* (iOS) y el API valida que la llave vive en hardware seguro y que la app es genuina. **Obligatoria en la app authenticator; opcional por cliente en el SDK** (`device_attestation_required`, HU-C4).
- `deviceId` y la referencia a la llave quedan en Keystore/Keychain; nada en preferencias en claro.

| Función (SDK móvil) | Qué hace |
|---|---|
| `NokNok.registerDevice(userToken)` → resultado | Modo B: crea la llave, la registra y regresa el resultado firmado |
| `NokNok.linkFromQr(text)` → `LinkRequest` | Modo A: verifica la firma del QR y trae cliente y correo enmascarado |
| `NokNok.confirmLink(request)` | Modo A: biometría, crea la llave y registra |
| `NokNok.accounts()` → lista | Cuentas vinculadas en este celular (cliente, correo enmascarado, `deviceId`). En la app del cliente hay una sola |
| `NokNok.setPushToken(token)` | Actualiza el token en **todas** las cuentas del celular, con una petición firmada por la llave de cada una |
| `NokNok.deviceStatus(account)` | `ACTIVE` / `REVOKED` / `NOT_LINKED` |
| `NokNok.unlinkDevice(account)` | Quita el celular de esa cuenta y borra su llave local |

### SDK web (René)
| Función | Qué hace |
|---|---|
| `NokNok.linkDevice(userToken, { container? })` → eventos | Pide el QR, lo pinta, abre el socket y emite `scanned`, `linked(resultado)`, `expired`; al vencer emite `expired` y el sitio vuelve a llamar `linkDevice` con un `userToken` nuevo |
| `cancel()` | Cancela y cierra el socket |

### App de referencia
- Web (Fido2Bank): "Seguridad" → "Agregar celular" → QR → "Celular vinculado: iPhone 12".
- App del cliente: "Ajustes" → "Aprobar accesos a la web con este celular" → biometría → "Listo".

## Errores
| Código | Dónde | Cuándo |
|---|---|---|
| `NN-TOKEN` | Ambos | `userToken` inválido o usado |
| `NN-QR-INVALID` | App | Firma del QR inválida o de otro ambiente |
| `NN-EXPIRED` / `NN-USED` | Ambos | QR vencido o ya usado |
| `NN-PLATFORM` | App | Sin bloqueo de pantalla o sin hardware seguro |
| `NN-ATTESTATION` | App | La atestación falla (llave fuera de hardware seguro, app modificada) cuando es obligatoria |
| `NN-CANCELED` | App | El usuario canceló la biometría o el vínculo |

## Casos límite
- **Perdió el celular:** entra al sitio con su login, quita el celular (HU-C3) y vincula otro. Esto **sustituye a HU-C2**.
- Escanean el QR de vínculo con un celular ajeno: la app muestra cliente y correo enmascarado antes de vincular; el dueño ve el aviso "Celular vinculado: …" en el sitio y lo puede quitar. La vigencia corta (`link_ttl`) lo limita.
- Cambia de celular: vincula el nuevo y el anterior queda revocado (DEC-16).
- Reinstala la app: pierde la llave → vincular de nuevo.

## Criterios de aceptación
1. Sin `userToken` válido (B) o QR vigente de un solo uso (A) no se vincula ningún celular.
2. La llave privada nunca sale del hardware seguro y cada uso pide biometría o PIN del equipo.
3. Con atestación obligatoria, un celular sin hardware seguro o una app modificada no se vincula.
4. Al vincular un celular nuevo, el anterior queda revocado y sus solicitudes canceladas.
5. El cliente recibe un resultado firmado con el `deviceId` y el modelo.
6. Mismo comportamiento en Android e iOS, en la app authenticator y en el SDK.

## Preguntas cerradas (11/12/2026)
1. Atestación de la llave: obligatoria en la app authenticator, opcional por cliente en el SDK (DEC-26).
2. Biometría **o** PIN del equipo para aprobar (DEC-27).

## Estado del prototipo
Enlace por QR implementado (`LinkQr`, `ServerPublicKeys`, `ConfirmLink`, ECIES, socket `:8016`) en la app KMP (Android completo, iOS probado). No crea llave del dispositivo ni comprueba que el celular sea del usuario; no hay `userToken`.

# HU-F1 · Habilitar passkey o llave física (enrolamiento web)

| Versión | Fecha | Fase | Piezas | Sustituye |
|---|---|---|---|---|
| 3.0 | 11/12/2026 | 1 · Web | API (Eduardo) · SDK web (René) · backend del cliente | v2.1 (enrolamiento en el celular), HU-F5 (registro de llave), HU-001, HU-002 |

## Historias
- **Usuario final:** Como usuario que ya entró al sitio con mi contraseña, quiero habilitar una passkey (huella, rostro o PIN del equipo) o mi llave física, para la próxima vez entrar sin contraseña.
- **Integrador:** Como cliente, quiero agregar un botón en mi sitio que llame al SDK con el correo de mi usuario y me regrese qué método quedó habilitado y su id, sin rehacer mi registro ni mi login.

## Decisiones que aplican
DEC-02 sin contraseña · DEC-18 web primero · DEC-19 `userToken` firmado por el cliente · DEC-20 resultado firmado · DEC-21 sin WS ni S2S · DEC-22 `rpId` del dominio del cliente.

## Precondiciones
- El cliente está dado de alta en el panel de control: origen web, `rpId`, llave pública para el `userToken` (HU-C4).
- El usuario **ya inició sesión** en el sitio del cliente con su login tradicional.
- Navegador con WebAuthn. Para passkey: equipo con bloqueo (Windows Hello, Touch ID…) o gestor de passkeys. Para llave: llave FIDO2 con PIN (USB o NFC).

## Secuencia
```
Usuario     Sitio cliente + SDK web            Backend cliente            API Nok Nok
  │ "Habilitar passkey" / "Registrar llave"       │                          │
  │──────────►│ pide userToken ─────────────────►│ firma JWT {email} con    │
  │           │◄──────────────────── userToken ──│ su llave privada (5 min) │
  │           │ NokNok.enroll(userToken, 'passkey' | 'security_key')
  │           │ ─────────────────────────────────────────────────────────► POST /v1/register/options
  │           │                                                             valida userToken; crea user si no existe
  │           │◄──────────────────────────────── requestId + CreationOptions
  │◄ diálogo del navegador: huella / rostro / PIN, o tocar la llave
  │           │ ─────────────────────────────────────────────────────────► POST /v1/register/verify
  │           │                                                             valida atestación, origen y rpId; guarda credential
  │           │◄──────────────── resultado firmado { ok, method, id, name }
  │           │ entrega el resultado ──────────►│ valida la firma y que el
  │           │                                  │ correo sea el de su usuario;
  │◄ "Listo, ya puedes entrar con tu passkey"     │ guarda method + id (opcional)
```

## Alcance por pieza

### Backend del cliente
- Firma el **`userToken`** (JWT ES256) con su llave privada; la pública está en el panel de control.
  - Claims: `iss = clientId`, `aud = "noknok"`, `sub = email`, `ext = externalUserId?`, `iat`, `exp` (máx. 5 min), `jti` (único), `kid` en el header.
  - Solo lo firma para el correo **de su usuario con sesión activa**.
- Valida el resultado con el JWKS de Nok Nok y guarda `method` e `id` si quiere mostrarlos o quitarlos después.
- Nok Nok entrega ejemplos en Node, .NET y Java (una librería JWT estándar; sin llamadas HTTP a Nok Nok).

### API (Eduardo)
| Endpoint | Quién | Entrada | Salida |
|---|---|---|---|
| `POST /v1/register/options` | SDK web | `userToken`, `type` (`PASSKEY`/`SECURITY_KEY`) | `requestId`, `PublicKeyCredentialCreationOptions`, `expiresAt` (2 min) |
| `POST /v1/register/verify` | SDK web | `requestId`, atestación | **resultado firmado** |
| `GET /v1/.well-known/jwks.json` | Backend del cliente | — | llaves públicas de Nok Nok para validar resultados |

Opciones de registro según el tipo:
| | `PASSKEY` | `SECURITY_KEY` |
|---|---|---|
| `authenticatorAttachment` | — (plataforma o gestor sincronizado) | `cross-platform` |
| `hints` | `client-device` | `security-key` |
| `residentKey` | `required` | `required` |
| `userVerification` | `required` | `required` (llave con PIN) |
| `attestation` | `none` | `direct` si el cliente exige atestación; si no, `none` |
| `excludeCredentials` | credenciales ya registradas del usuario (no duplicar) | igual |

Reglas:
- **Identificación del usuario (DEC-25):** por `clientId` + `externalUserId` si viene en el `userToken` (claim `ext`); si no, por correo. Si viene `ext` y el correo cambió, se actualiza el correo.
- `userToken`: firma con una llave activa del cliente, `aud`, `exp` ≤ 5 min, `jti` no usado (se guarda en `used_token` hasta que vence). Se consume en `options`.
- `rp.id` = `rpId` del cliente (DEC-22); el origen de `clientDataJSON` debe ser un origen registrado del cliente.
- El `user.id` de WebAuthn es un identificador aleatorio de Nok Nok (no el correo); `user.name` = correo.
- Con atestación exigida (opcional por cliente): se valida contra el MDS3 de la FIDO Alliance y la lista de AAGUID permitidos.
- `name` de la credencial: del AAGUID ("YubiKey 5 NFC", "Gestor de contraseñas de Google", "iCloud Keychain"); si no se conoce, "Passkey" o "Llave de seguridad".
- Límite de credenciales por usuario: **10**, configurable por cliente.
- Si el cliente no tiene permitido el método pedido (panel de control), se responde `NN-NOT-SUPPORTED`.

Resultado firmado (JWT ES256, `exp` 2 min):
```json
{ "iss": "noknok", "aud": "<clientId>", "sub": "<email>", "ext": "<externalUserId?>",
  "event": "ENROLLED", "method": "PASSKEY | SECURITY_KEY",
  "credential": { "id": "<id Nok Nok>", "name": "YubiKey 5 NFC", "createdAt": "…" },
  "jti": "…", "iat": 0, "exp": 0 }
```

### Datos
`user` (alta si no existe, por `clientId` + `externalUserId` o `email`) · `webauthn_request` · `credential` · `used_token`.

### SDK web (René)
| Función | Qué hace |
|---|---|
| `NokNok.init({ clientId, apiUrl })` | Configura el cliente y la URL del API por ambiente (el origen lo da el navegador) |
| `NokNok.isSupported()` → `{ passkey, securityKey }` | Para decidir qué botones mostrar |
| `NokNok.enroll(userToken, 'passkey' \| 'security_key')` → `Promise<string>` | `options` → `navigator.credentials.create` → `verify`; regresa el **resultado firmado** (JWT) para que el sitio lo mande a su backend |

- Errores tipados (`NN-TOKEN`, `NN-CANCELED`, `NN-FIDO`, `NN-NOT-SUPPORTED`…).
- UI opcional: botones "Habilitar passkey" y "Registrar llave de seguridad" con sus textos de ayuda.

### SDK Android (Alberto) / SDK iOS (Luis) · fase 2, en la app del cliente
Para el cliente que también tiene app (o **solo** app, como un cliente B): las **mismas funciones** que el SDK web, con el mismo `userToken` y el mismo resultado firmado.

| Función | Qué hace |
|---|---|
| `NokNok.enroll(userToken, PASSKEY \| SECURITY_KEY)` → resultado | Android: Credential Manager (`CreatePublicKeyCredentialRequest`; llave por NFC/USB). iOS: `ASAuthorizationPlatformPublicKeyCredentialProvider` / `ASAuthorizationSecurityKeyPublicKeyCredentialProvider` |
| `NokNok.init(clientId, apiUrl)` | Igual que en la web. La app authenticator solo pasa `apiUrl`: el `clientId` llega en cada QR |
| `NokNok.isSupported()` | Igual que en la web |

- La passkey queda con el `rpId` = dominio del cliente, así que **la misma passkey sirve en su web y en su app** (si usa un gestor sincronizado).
- Requisito del cliente: publicar en su dominio `/.well-known/assetlinks.json` (paquete + SHA-256) y `/.well-known/apple-app-site-association` (`webcredentials` con TeamID.bundle), y registrar sus apps en el panel de control. El API valida el origen `android:apk-key-hash:…` contra esas apps.
- Para usar el celular como **aprobador de la web** se usa HU-M1 (`registerDevice`), no una passkey.

### Panel de control
Origen web, `rpId`, llaves públicas del cliente (`kid`), `attestation_required`, AAGUID permitidos, límite de credenciales (HU-C4).

### App de referencia (Fido2Bank)
Después del login tradicional → "Seguridad" → "Habilitar passkey" / "Registrar llave de seguridad" → diálogo del navegador → "Listo, ya puedes entrar con tu passkey".

## Estados de `webauthn_request`
`PENDING` → `COMPLETED` | `EXPIRED` | `FAILED`. Un estado final no cambia.

## Errores
| Código | Cuándo |
|---|---|
| `NN-TOKEN` | `userToken` inválido, vencido, ya usado o de otro cliente |
| `NN-EXPIRED` | Más de 2 min entre `options` y `verify` |
| `NN-FIDO` | Atestación inválida, origen o `rpId` distintos, modelo de llave no permitido |
| `NN-DUPLICATE` | Esa passkey o llave ya está registrada para el usuario (el navegador lo detecta con `excludeCredentials`) |
| `NN-LIMIT` | El usuario llegó al máximo de credenciales |
| `NN-CANCELED` · `NN-NOT-SUPPORTED` | Ver modelo común |

## Casos límite
- El usuario cierra el diálogo: `NN-CANCELED`; el sitio pide un `userToken` nuevo para reintentar.
- Registra una passkey en un gestor sincronizado (Google, iCloud): la misma passkey sirve en sus otros equipos con ese gestor. Es **una** credencial.
- Registra varias llaves físicas (principal y respaldo): cada una es una credencial con su `id`.
- El correo cambió en el sistema del cliente: si manda `externalUserId`, el siguiente `userToken` actualiza el correo; si no, el correo nuevo es un usuario nuevo y el anterior se da de baja (HU-C3).
- La passkey ya existe en el gestor (registro anterior que se quitó en Nok Nok): el navegador crea una nueva; la anterior queda huérfana en el gestor (ver HU-C3).

## Criterios de aceptación
1. Sin `userToken` válido del cliente no se entregan opciones de registro.
2. Un `userToken` no se puede usar dos veces ni después de vencer.
3. La credencial queda con el `rpId` del cliente y solo se acepta desde un origen registrado.
4. `security_key` solo acepta llaves externas con PIN; `passkey` acepta autenticador del equipo o gestor sincronizado.
5. El resultado está firmado por Nok Nok y dice correo, método, `id` y nombre; un resultado alterado no pasa la validación del backend del cliente.
6. Con atestación exigida, una llave fuera de la lista se rechaza.
7. Ningún token, `challenge` ni atestación aparece en logs.
8. Los errores FIDO responden 4xx con `NN-FIDO`, nunca 500.

## Fuera de alcance
Contraseña (DEC-02) · OTP de Nok Nok (el cliente ya autenticó al usuario) · prueba de vida (si un cliente la pide) · vincular el celular como aprobador (HU-M1).

## Preguntas cerradas (11/12/2026)
1. Identificación: correo + `externalUserId` opcional que manda sobre el correo (DEC-25).
2. Límite: 10 credenciales por usuario, configurable por cliente.
3. Sin alternativa servidor a servidor en la fase 1: solo `userToken` firmado (DEC-21); se agrega si un cliente lo pide.

## Estado del prototipo
Registro web con contraseña + OTP + passkey (WebAuthn del navegador) + prueba de vida en Fido2Bank; `RegisterPassKey` acepta cualquier `identityId` sin autenticación. No existen `userToken`, resultado firmado, registro de llave física ni configuración por cliente.

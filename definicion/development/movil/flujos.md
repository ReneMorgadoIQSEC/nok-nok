# Móvil · flujos

> Cómo recorre cada funcionalidad el SDK por dentro: capa por capa y llamada por llamada. Reglas y errores completos en cada HU; endpoints en [`../API/README.md`](../API/README.md).
> Capas: **App** (la del cliente, la authenticator o la demo) → **`NokNok`** (fachada pública) → **caso de uso** → **repositorio / plataforma** → **API**.

## Fase 1 · passkey o llave en la app (cliente B, y A en su app)

### F1 · Habilitar passkey o llave
```
App                       NokNok / EnrollUseCase                 Plataforma                    API
 pide userToken a su backend
 enroll(activity, token, PASSKEY) ─► POST /v1/register/options ─────────────────────────────► valida userToken
                           ◄────────────────────────────────── requestId + creationOptions (JSON WebAuthn)
                           PasskeyManager.create(activity, options)
                             └─ Credential Manager: CreatePublicKeyCredentialRequest
                                (SECURITY_KEY: la misma petición; el sistema ofrece NFC/USB)
                           ◄── registrationResponseJson (o cancelación)
                           POST /v1/register/verify ──────────────────────────────────────────► valida atestación y origen
                           ◄────────────────────────────────── resultado firmado (JWT)
 ◄── Success(jwt) ── la app lo manda a su backend, que lo valida con el JWKS
```
- Cancelación → `NN-CANCELED`; sin proveedor de passkeys → `NN-NOT-SUPPORTED` (el KMP ya separa estos casos en `NOK_PasskeyManager`).
- El origen que ve el API es `android:apk-key-hash:…`; por eso la app tiene que estar en el `assetlinks.json` del cliente y registrada en el panel.

### C1 · Entrar con passkey o llave
```
App ── pide nonce a su backend
 login(activity, email, PASSKEY, nonce) ─► POST /v1/login/options ─► requestId + requestOptions
                           PasskeyManager.get(activity, options)  (GetPublicKeyCredentialOption)
                           POST /v1/login/verify ─► resultado LOGIN con el nonce
 ◄── Success(jwt) ── su backend lo valida (firma, aud, exp, nonce) y crea SU sesión
```

### C3 · Métodos del usuario
`list(token)` → `GET /v1/credentials` · `remove(token, id)` → `DELETE /v1/credentials/{id}` · `deleteUser(token)` → `DELETE /v1/user`. Un `userToken` por llamada. Sin plataforma.

## Fase 2 · el celular como aprobador de la web

### Llave del dispositivo (`DeviceKeyManager`)
- Una llave EC P-256 **por cuenta** (cliente + usuario), alias `nn_<clientId>_<deviceId>`, en AndroidKeyStore (StrongBox si existe), no exportable.
- Uso con biometría o PIN del equipo (`AUTH_BIOMETRIC_STRONG or AUTH_DEVICE_CREDENTIAL`), con `BiometricPrompt` + `CryptoObject`.
- Atestación: la cadena de certificados de *Key Attestation* de la llave se manda al vincular (obligatoria en la authenticator).
- ⚠️ T1 pendiente con Eduardo: cómo se firman las peticiones en segundo plano (push token).

### M1-B · Vincular desde la app del cliente (cliente A)
```
App ── pide userToken
 registerDevice(activity, token) ─► DeviceKeyManager.create(alias)  + biometría
                                  ─► firma el jti del token (prueba de posesión)
                                  ─► POST /v1/devices {userToken, llave pública, firma, atestación?, pushToken, modelo, SO}
                                  ◄─ deviceId + resultado DEVICE_LINKED
                                  AccountStore.save(clientId, deviceId, alias)
 ◄── Success(jwt)
```

### M1-A · Vincular con la app authenticator (cliente C)
```
Authenticator (pantalla Agregar cuenta) ── lector QR (pantallas del SDK)
 linkFromQr(texto) ─► QrVerifier: firma ECDSA del QR con la llave de Nok Nok (fija en la app; si no cuadra, GET /v1/keys una vez)
                   ─► GET /v1/devices/link/{linkId} (secreto del QR) ─► cliente, logo, correo enmascarado
 ◄── LinkRequest ── pantalla "¿Vincular con FidoSalud · c***@mail.com?"
 confirmLink(activity, request) ─► crea la llave + biometría ─► POST /v1/devices {linkId, secreto, llave pública, firma, atestación, pushToken}
                                ◄─ deviceId ─► AccountStore.save(...)   (la web recibe LINKED por el socket)
```
- Se reutiliza del KMP: `NOK_QrScanner` (CameraX + ML Kit), la verificación SHA256withECDSA de `NOK_EnlaceCrypto` y el reintento si rotaron las llaves (`EnlazarDispositivo_UseCase`). **Se quita el ECIES** (DEC-28).

### F3 · Aprobar un login web por QR
```
Authenticator o app A ── lector QR
 scanLoginQr(texto) ─► QrVerifier ─► elige la cuenta por el clientId del QR (sin cuenta → NN-NO-ACCOUNT)
                    ─► GET /v1/auth/requests/{id} firmado por la llave de esa cuenta ─► contexto + challenge
 ◄── AuthRequest ── pantalla "¿Eres tú?" (cliente, navegador, SO, ubicación, hora)
 approve(activity, request) ─► biometría ─► firma requestId + challenge ─► POST …/approve   (la web recibe APPROVED)
 reject(request)            ─► POST …/reject
```

### F4 · Aprobar un login web por push
```
FirebaseMessagingService de la app ── onMessageReceived(data {requestId, deviceId})
 handlePush(data) ─► busca la cuenta por deviceId ─► GET /v1/auth/requests/{id} firmado ─► contexto + 3 opciones
 ◄── AuthRequest ── notificación → al tocarla, "¿Eres tú?" con los 3 números
 approve(activity, request, matchNumber) ─► biometría ─► POST …/approve {firma, número}
onNewToken(token) ─► setPushToken(token) ─► PUT /v1/devices/{deviceId}/push-token en cada cuenta
```
- Se reutiliza del KMP: `NOK_FirebaseMessagingService`, `NOK_PushManager`, el canal de notificaciones y el permiso `POST_NOTIFICATIONS` (Android 13+). Cambia el tipo de mensaje (`device_linked` → solicitud de aprobación).

### Quitar el celular
`unlinkDevice(account)` → `DELETE /v1/devices/{deviceId}` firmado → borra la llave del Keystore y la cuenta del `AccountStore`. Si el usuario lo quitó desde la web (C3), `deviceStatus(account)` regresa `REVOKED` y la app limpia la cuenta.

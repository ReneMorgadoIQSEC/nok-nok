# HU-C1 · Inicio de sesión con passkey o llave física (web)

| Versión | Fecha | Fase | Piezas | Sustituye |
|---|---|---|---|---|
| 3.0 | 11/12/2026 | 1 · Web | API (Eduardo) · SDK web (René) · backend del cliente | v2.1 (passkey en el celular), HU-F5 (login con llave), implícita en HU-003 |

## Historias
- **Usuario final:** Como usuario con una passkey o llave habilitada, quiero escribir mi correo y entrar con mi huella, rostro, PIN o tocando mi llave, sin contraseña.
- **Integrador:** Como cliente, quiero llamar una función del SDK con el correo y el método, y recibir un resultado firmado que mi backend valida para crear mi sesión.

## Decisiones que aplican
DEC-18 web primero · DEC-20 resultado firmado con `nonce` · DEC-21 sin WS ni S2S · DEC-22 `rpId` del cliente.

## Precondiciones
- El usuario habilitó al menos un método (HU-F1).
- La página de login del cliente tiene un `nonce` que generó su backend y guardó en la sesión (anónima) del navegador.

## Secuencia
```
Usuario     Sitio cliente + SDK web                  API Nok Nok                  Backend cliente
  │ correo + "Entrar con passkey" / "Entrar con llave"   │                            │
  │──────────►│ NokNok.login(email, método, nonce) ─────► POST /v1/login/options
  │           │◄──────────── requestId + RequestOptions (allowCredentials del tipo pedido)
  │◄ diálogo del navegador: huella / rostro / PIN, o tocar la llave
  │           │ ───────────────────────────────────────► POST /v1/login/verify
  │           │                                          valida firma, origen, rpId, signCount
  │           │◄──────────── resultado firmado { email, method, id, nonce }
  │           │ entrega el resultado ─────────────────────────────────────────────► valida firma, aud, exp
  │           │                                                                     y nonce (lo consume)
  │◄ entra ───────────────────────────────────────────────────────────────────── crea SU sesión
```

## Alcance por pieza

### Backend del cliente
- Genera un `nonce` aleatorio por intento de login, lo guarda en la sesión del navegador y lo pone en la página.
- Valida el resultado: firma con el JWKS de Nok Nok, `aud = clientId`, `exp`, `event = LOGIN`, `nonce` igual al guardado (y lo borra). Con eso sabe **qué usuario** entró y **con qué método**, y crea su sesión.

### API (Eduardo)
| Endpoint | Quién | Entrada | Salida |
|---|---|---|---|
| `POST /v1/login/options` | SDK web | `clientId`, `email`, `type` (`PASSKEY`/`SECURITY_KEY`), `nonce` | `requestId`, `PublicKeyCredentialRequestOptions` (`challenge`, `rpId`, `allowCredentials` del tipo, `userVerification: required`, `hints`), `expiresAt` (2 min) |
| `POST /v1/login/verify` | SDK web | `requestId`, aserción | **resultado firmado** |

Reglas:
- **No revela si el correo existe:** si no hay credenciales de ese tipo, `options` responde igual, con `allowCredentials` falsos pero estables para ese correo; el error sale como `NN-FIDO` en el navegador o en `verify`.
- `allowCredentials` solo con las credenciales **activas** del tipo pedido (`transports` incluidos para que el navegador abra el diálogo correcto).
- Verifica firma, `challenge`, origen registrado, `rpId`, `userVerification` y que `signCount` avance si el autenticador lo usa; actualiza `signCount` y `lastUsedAt`.
- La aserción debe ser de una credencial **de ese usuario y de ese cliente**.
- Si el cliente no tiene permitido el método pedido (panel de control), se responde `NN-NOT-SUPPORTED`.
- El `nonce` se copia tal cual al resultado; Nok Nok no lo interpreta.
- Límite de intentos por correo y por IP.

Resultado firmado (JWT ES256, `exp` 2 min):
```json
{ "iss": "noknok", "aud": "<clientId>", "sub": "<email>", "ext": "<externalUserId?>",
  "event": "LOGIN", "method": "PASSKEY | SECURITY_KEY",
  "credential": { "id": "<id Nok Nok>", "name": "YubiKey 5 NFC" },
  "nonce": "<nonce del cliente>", "jti": "…", "iat": 0, "exp": 0 }
```

### Datos
`webauthn_request` (operación `LOGIN`, `nonce`) · `credential.signCount`, `credential.lastUsedAt`.

### SDK web (René)
| Función | Qué hace |
|---|---|
| `NokNok.login(email, 'passkey' \| 'security_key', nonce)` → `Promise<string>` | `options` → `navigator.credentials.get` → `verify`; regresa el **resultado firmado** para el backend del cliente |
| `NokNok.isSupported()` | Igual que HU-F1 |

- UI opcional: campo de correo + botones "Entrar con passkey" / "Entrar con llave de seguridad".
- El sitio decide qué botones mostrar (por ejemplo, con lo que guardó del resultado de HU-F1, o mostrando ambos).

### SDK Android (Alberto) / SDK iOS (Luis) · fase 2, en la app del cliente
`NokNok.login(email, PASSKEY | SECURITY_KEY, nonce)` → resultado firmado, igual que en la web, con Credential Manager (`GetPublicKeyCredentialOption`) / `ASAuthorization…Provider`. Sirve para el cliente que solo tiene app (cliente B): su app pide el `nonce` a su backend, llama al SDK y le entrega el resultado. Mismos requisitos de `.well-known` y apps registradas que HU-F1.

### App de referencia (Fido2Bank)
Pantalla de login: correo + contraseña (login del cliente) y, debajo, "Entrar con passkey" / "Entrar con llave de seguridad".

## Errores
| Código | Cuándo |
|---|---|
| `NN-FIDO` | Firma inválida, credencial de otro usuario/cliente, o el usuario no tiene ese método (mensaje genérico: "No se pudo validar tu llave") |
| `NN-EXPIRED` | Más de 2 min entre `options` y `verify` |
| `NN-RATE` | Demasiados intentos para ese correo o IP |
| `NN-CANCELED` · `NN-NOT-SUPPORTED` | Ver modelo común |

## Casos límite
- La passkey se borró del gestor: el navegador no encuentra credencial → `NN-CANCELED`/`NN-FIDO`; el usuario entra con la contraseña y vuelve a habilitar (HU-F1).
- La credencial se quitó en Nok Nok (HU-C3) pero sigue en el gestor: `verify` responde `NN-FIDO`.
- `signCount` retrocede (posible clon): se rechaza y se registra como evento de seguridad.
- Alguien roba un resultado firmado: no le sirve sin el `nonce` de la sesión del navegador original y vence en 2 min.
- Phishing: un sitio falso no obtiene una firma válida, porque la credencial está ligada al `rpId` y al origen del cliente.

## Criterios de aceptación
1. Solo una credencial activa del usuario y del tipo pedido inicia sesión.
2. La respuesta de `options` no permite saber si un correo tiene cuenta.
3. El resultado está firmado, trae el `nonce` y vence en 2 min; un resultado reusado o alterado no pasa la validación del backend del cliente.
4. Una credencial quitada (HU-C3) ya no inicia sesión.
5. Funciona en Chrome, Edge, Safari y Firefox recientes, con passkey de plataforma, gestor sincronizado y llave USB/NFC.

## Fuera de alcance
Aprobación desde el celular (fase 2: HU-F3/F4). **Después** (mejoras sin cambio de diseño): login sin escribir el correo (autocompletado de passkeys; las credenciales ya son residentes) y confirmación de operaciones (*step-up*) con texto en el `challenge`.

## Preguntas cerradas (11/12/2026)
1. Login sin correo: después (fuera de alcance).
2. Confirmación de operaciones: después (fuera de alcance).

## Estado del prototipo
Login con passkey en Fido2Bank contra `ValidatePassKey`; la sesión queda en `localStorage` (sin resultado firmado ni validación en servidor). Sin login con llave física.

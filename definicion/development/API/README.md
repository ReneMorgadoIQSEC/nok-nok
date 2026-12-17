# API Nok Nok `/v1` · resumen para desarrollo

> 14/12/2026 · Resumen de lo que expone el backend multicliente y cómo lo usan los SDK. **La fuente de verdad son las HU** (`../../product_definition/hu/`, DEC-17); si algo aquí no coincide, manda la HU.
> Responsable: Eduardo Hernández · Repo: `Web/nok-nok`, proyecto nuevo con rutas `/v1` (DEC-31) · QA: `https://noknok-api.marindevsolutions.com`.

## 1. Tres formas de probar quién es quién
| Forma | Quién la genera | Se usa en |
|---|---|---|
| **`userToken`** (JWT ES256, 5 min, un uso; claims `iss = clientId`, `aud = "noknok"`, `sub = email`, `ext?`, `jti`) | Backend del cliente, con su llave privada | Habilitar, listar, quitar, baja, vincular por SDK (F1, C3, M1-B) |
| **Firma WebAuthn** (passkey o llave física) | El autenticador del usuario | Login con passkey o llave (C1) |
| **Firma de la llave del celular** (EC P-256, no exportable) | El celular vinculado | Todo lo que hace el celular después de vincularse (F3, F4, push token, quitar) |

Lo que regresa Nok Nok siempre es el mismo **resultado firmado** (JWT ES256, 2 min, JWKS público) que valida el backend del cliente: `ENROLLED`, `LOGIN` (con `nonce`), `REMOVED`, `USER_DELETED`, `DEVICE_LINKED`.

## 2. Endpoints
### Fase 1 · web (y passkey en app)
| Endpoint | Llama | Autenticación | Responde | HU |
|---|---|---|---|---|
| `POST /v1/register/options` | SDK | `userToken` | `requestId`, opciones de creación | F1 |
| `POST /v1/register/verify` | SDK | `requestId` + atestación | Resultado `ENROLLED` | F1 |
| `POST /v1/login/options` | SDK | Público (`clientId`, correo, método, `nonce`) con límite | `requestId`, challenge | C1 |
| `POST /v1/login/verify` | SDK | Firma WebAuthn | Resultado `LOGIN` | C1 |
| `GET /v1/credentials` | SDK | `userToken` | Lista de métodos | C3 |
| `DELETE /v1/credentials/{id}` | SDK | `userToken` | Resultado `REMOVED` | C3 |
| `DELETE /v1/user` | SDK o backend del cliente | `userToken` | Resultado `USER_DELETED` | C3 |
| `GET /v1/.well-known/jwks.json` | Backend del cliente | — | Llaves públicas de Nok Nok | F1 |

### Fase 2 · celular
| Endpoint | Llama | Autenticación | Responde | HU |
|---|---|---|---|---|
| `POST /v1/devices/link` | SDK web | `userToken` | QR de vínculo, `ticket` | M1-A |
| `GET /v1/devices/link/{linkId}` | App authenticator | Secreto del QR | Nombre y logo del cliente, correo enmascarado | M1-A |
| `POST /v1/devices/link/{linkId}/cancel` | SDK web | `ticket` | `ok` | M1-A |
| `POST /v1/devices` | App authenticator o SDK móvil | Secreto del QR **o** `userToken` + firma de la llave nueva (+ atestación) | `deviceId`, resultado `DEVICE_LINKED` | M1 |
| `PUT /v1/devices/{deviceId}/push-token` | SDK móvil | Firma del celular | `ok` | M1, F4 |
| `GET /v1/devices/{deviceId}` | SDK móvil | Firma del celular | `status` | M1 |
| `DELETE /v1/devices/{deviceId}` | SDK móvil | Firma del celular | `ok` (queda `REVOKED`) | C3 |
| `POST /v1/login/device` | SDK web | Público (`clientId`, correo, `QR`/`PUSH`, `nonce`) con límite | `requestId`, QR o `matchNumber`, `ticket` | F3, F4 |
| `GET /v1/auth/requests/{id}` | SDK móvil | Firma del celular | Contexto + challenge (+ 3 opciones en push) | F3, F4 |
| `POST /v1/auth/requests/{id}/approve` · `/reject` | SDK móvil | Firma del celular (+ número en push) | `ok` | F3, F4 |
| `POST /v1/auth/requests/{id}/cancel` | SDK web | `ticket` | `ok` | F3, F4 |
| `WS /v1/events?ticket=` | SDK web | `ticket` de un uso, ligado al origen | `SCANNED`, `LINKED`, `APPROVED`, `REJECTED`, `EXPIRED`, `CANCELED`, `PUSH_FAILED` | M1, F3, F4 |
| `GET /v1/keys` | Apps | — | Llaves públicas para verificar el QR | M1, F3 |

**Push:** solo lleva `requestId` + `deviceId` y un texto genérico. App authenticator → canal de Nok Nok; app del cliente → canal del cliente (DEC-04).

## 3. Datos
`client` · `client_key` · `client_origin` · `client_app` · `client_config` · `audit_log` (panel, HU-C4) · `user` (correo único por cliente + `externalUserId?`) · `credential` (`PASSKEY`/`SECURITY_KEY`) · `webauthn_request` · `used_token` · fase 2: `device` · `link_request` · `auth_request`.

## 4. Errores
JSON `{ "code": "NN-…", "message": "…" }` con 4xx; nunca detalles internos ni 500 por fallas FIDO. Códigos: `NN-CLIENT`, `NN-TOKEN`, `NN-RATE`, `NN-EXPIRED`, `NN-FIDO`, `NN-CANCELED`, `NN-NOT-SUPPORTED`, `NN-DUPLICATE`, `NN-LIMIT`; fase 2: `NN-QR-INVALID`, `NN-USED`, `NN-PLATFORM`, `NN-ATTESTATION`, `NN-NO-ACCOUNT`, `PUSH_FAILED`.

## 5. Qué se reutiliza del prototipo (`AuthenticationServer`, rama `NokNokQA`)
| Se reutiliza (adaptado) | Se retira | Es nuevo |
|---|---|---|
| .NET 8, Controller → Service → Repository, Dapper + funciones de PostgreSQL | Contraseña, OTP/Fielnet, prueba de vida | Multicliente (tablas `client_*`, scripts del panel) |
| `OptionsPassKey`, `RegisterPassKey`, `ValidatePassKey` (Fido2NetLib): dominio y orígenes desde la tabla del cliente, usuario desde el `userToken`, opciones de llave física | `Login*`, `Recovery`, `GetIdentityIdByEmail`, JWT de sesión | Validación del `userToken`, resultado firmado y JWKS |
| `GetCredentials` / `DeleteCredential` → C3 con `userToken` | ECIES (DEC-28) | Solicitud de login por celular (`auth_request`) |
| QR firmado ECDSA (`LinkQr`, `ServerKeyService` con PEM) | Configuración en `appsettings`, `.well-known` fijos en IIS, llaves en el almacén de Windows | Aprobación firmada con la llave del celular, número de coincidencia, atestación |
| `DeviceLinkSocket` (`pg_notify`) → `/v1/events` con `ticket` | Base `dbellave` y su esquema sin cliente | Push de aprobación por dos canales |
| Envío FCM · límites anti-abuso del OTP | | `audit_log` |

**No heredar:** endpoints sin autenticación, `appsettings.json` en git, errores con detalles de PostgreSQL, fallas FIDO como 500.

## 6. Seguridad
El diseño es seguro: firma ligada al dominio (anti-phishing), `userToken` de un uso, resultado con `nonce`, respuestas que no revelan cuentas, llave del celular no exportable, push sin datos personales, `ticket` del socket de un uso. Dos riesgos, como nota: QR de login reenviado a la víctima (lo mitiga el contexto del "¿Eres tú?") y QR de vínculo visto por otro, que desplaza el celular del dueño (lo mitigan la vigencia corta y el aviso en el sitio).

## 7. Notas abiertas para Eduardo (fase 2)
- **T1:** la llave del celular pide biometría en cada uso, pero el push token se renueva en segundo plano, y en F3/F4 el usuario pasaría dos veces la huella (traer el contexto y aprobar).
- **T2:** en iOS, App Attest no atestigua la llave del Secure Enclave; hay que ligarlas.
- **T3:** "solo apps registradas del cliente" solo se puede comprobar con atestación.
- **T4:** la push por el canal del cliente obliga a guardar su credencial de Firebase o APNs.
- **DEC-28** (sin ECIES): confirmarla al implementar.

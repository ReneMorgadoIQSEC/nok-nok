# Historias de usuario v3.0 (web primero)

> 11/12/2026 · **Cambio de enfoque (DEC-18, DEC-23):** Nok Nok se ofrece primero **en la web del cliente**. El cliente conserva su login tradicional y, con el SDK web, su usuario ya autenticado habilita una **passkey** o una **llave física FIDO2**; después inicia sesión con cualquiera de las dos pasando su correo. En la **fase 2** el celular se vincula como **aprobador** de la web (QR o push), con la app **Nok Nok Authenticator** o con el **SDK móvil** dentro de la app del cliente; el SDK móvil también permite passkey o llave en la app del cliente.
>
> Cada HU es **el único lugar** donde se detalla su funcionalidad (DEC-17). Decisiones en [`../decisiones.md`](../decisiones.md); tareas en Asana.

## Índice
### Fase 1 · Web
| HU | Funcionalidad | Piezas |
|---|---|---|
| [HU-F1](HU-F1-enrolamiento.md) | Habilitar passkey o llave física (enrolamiento web) | API · SDK web · backend del cliente |
| [HU-C1](HU-C1-login-passkey.md) | Inicio de sesión con passkey o llave física | API · SDK web · backend del cliente |
| [HU-C3](HU-C3-dispositivo.md) | Métodos del usuario (listar y quitar) | API · SDK web · backend del cliente |
| [HU-C4](HU-C4-mesa-de-control.md) | Panel de control | Panel de control · API |

### Fase 2 · Celular (DEC-23: app Nok Nok Authenticator y SDK móvil en paralelo)
| HU | Funcionalidad | Piezas |
|---|---|---|
| [HU-M1](HU-M1-vincular-dispositivo.md) | Vincular el celular aprobador (QR con la app authenticator, o directo con el SDK en la app del cliente) | API · socket · SDK web · SDK Android/iOS |
| [HU-F3](HU-F3-login-qr.md) | Entrar a la web aprobando con el celular (QR) | API · socket · SDK web · SDK Android/iOS |
| [HU-F4](HU-F4-autorizacion-push.md) | Entrar a la web aprobando con el celular (push) | API · push · SDK web · SDK Android/iOS |
| [HU-M2](HU-M2-app-authenticator.md) | App Nok Nok Authenticator (multicliente) | Apps Android/iOS sobre el SDK |
| HU-F1 / HU-C1 | Passkey o llave **en la app del cliente** (cliente B, solo móvil): mismas funciones que en la web | SDK Android/iOS |

### Integradas o retiradas
| HU | Qué pasó |
|---|---|
| [HU-F5](HU-F5-llave-fisica.md) | Llave física: **integrada en F1 y C1** (deja de ser H5) |
| ~~[HU-C2](HU-C2-recuperacion-otp.md)~~ | Recuperación: retirada; la cubren HU-C3 + HU-F1/HU-M1 |
| ~~[HU-F2](HU-F2-login-contrasena.md)~~ | Contraseña: retirada (DEC-02) |

### Clientes simulados (DEC-33)
No hay cliente real; las HU se prueban con tres clientes simulados: **A** web + app (SDK web y SDK móvil), **B** solo app (SDK móvil), **C** solo web (SDK web + app Nok Nok Authenticator). Donde una HU dice "app de referencia" o "Fido2Bank", aplica al cliente simulado que corresponda.

---

## Modelo común (fase 1)

### Cómo se ve para el cliente
```
Backend del cliente                  Sitio del cliente + SDK web            API Nok Nok
 firma userToken(email) ───────────► NokNok.enroll(userToken, método) ───► options → navegador crea la credencial → verify
                                     ◄──────────────── resultado firmado { ok, método, id, nombre }
 firma userToken(email) ───────────► NokNok.list / remove(userToken, id) ─►
 pone un nonce en su página ───────► NokNok.login(email, método, nonce) ──► options → navegador firma el challenge → verify
 valida el resultado firmado ◄────── resultado firmado { email, método, id, nonce }
 y crea SU sesión
```

### Actores
| Actor | Qué es |
|---|---|
| **Usuario** | Persona final del cliente |
| **Sitio del cliente** | Su web, con el **SDK web** de Nok Nok |
| **Backend del cliente** | Dueño del login y de los usuarios. Firma el `userToken` y valida los resultados de Nok Nok |
| **API Nok Nok** | Backend multicliente `/v1` |
| **Panel de control** | Configuración de cada cliente (HU-C4) |

### Comunicación y seguridad (DEC-19, DEC-20, DEC-21)
**No hay WebSocket ni llamadas servidor a servidor en la fase 1.** Todo es HTTPS petición/respuesta entre el SDK web y el API; la confianza entre el cliente y Nok Nok va en **dos tokens firmados**, uno en cada sentido:

| Sentido | Qué | Quién firma | Quién valida | Para qué |
|---|---|---|---|---|
| Cliente → Nok Nok | **`userToken`** (JWT ES256, 5 min, un uso) | Backend del cliente con **su llave privada** | API Nok Nok con la llave pública registrada en el panel de control | Garantiza que el cliente responde por ese correo (enrolar, listar, quitar) |
| Nok Nok → cliente | **Resultado** (JWT ES256, 2 min) | API Nok Nok con su llave privada | Backend del cliente con el JWKS público de Nok Nok | Garantiza qué método se habilitó o con cuál entró el usuario |
| Navegador → Nok Nok | Firma WebAuthn | La passkey o la llave del usuario | API Nok Nok | Prueba de que el usuario tiene la credencial; incluye el **origen** y el `challenge`, así que no sirve en otro sitio |

Reglas:
- El **resultado** siempre lo valida el **backend** del cliente (firma, `aud = clientId`, `exp`, `nonce`). Leerlo solo en el front no sirve: se puede falsificar.
- El `nonce` del login lo genera el backend del cliente, lo guarda en su sesión y lo pone en la página. Al validar el resultado comprueba que coincida y lo consume (un solo uso).
- Ninguna llamada del SDK acepta "solo un correo" para cambiar algo: enrolar, listar y quitar exigen `userToken`; el login exige la firma WebAuthn.
- Ni Nok Nok guarda secretos del cliente (solo su llave **pública**) ni el cliente guarda secretos de Nok Nok.

### Entidades
| Entidad | Campos clave | Regla |
|---|---|---|
| `client` | `clientId`, `rpId`, orígenes, llaves públicas (`kid`), `attestation_required`, AAGUID permitidos, límites | Panel de control |
| `user` | `userId`, `clientId`, `email`, `externalUserId?`, `status` | Correo único **por cliente**; se crea en el primer enrolamiento |
| `credential` | `id` (propio de Nok Nok), `userId`, `type` (`PASSKEY`/`SECURITY_KEY`), `credentialId`, `publicKey`, `signCount`, `aaguid`, `name`, `transports`, `createdAt`, `lastUsedAt`, `status` | Varias por usuario (máx. por cliente, base 10) |
| `webauthn_request` | `requestId`, `clientId`, `userId?`, operación (`REGISTER`/`LOGIN`), `challenge`, `type`, `nonce?`, `expiresAt`, `usedAt` | Un solo uso, 2 min |
| `used_token` | `clientId`, `jti`, `expiresAt` | Evita reusar un `userToken` |

### Errores comunes
| Código | Cuándo | Mensaje al usuario (sugerido) |
|---|---|---|
| `NN-CLIENT` | `clientId` desconocido, inactivo u origen no registrado | "Servicio no disponible para este sitio" |
| `NN-TOKEN` | `userToken` inválido, vencido, ya usado o de otro cliente | "La operación venció. Inténtalo de nuevo" |
| `NN-RATE` | Límite de intentos | "Demasiados intentos. Intenta más tarde" |
| `NN-EXPIRED` | Pasaron más de 2 min entre `options` y `verify` | "La operación venció. Inténtalo de nuevo" |
| `NN-FIDO` | Firma/atestación inválida, origen o `rpId` no coinciden | "No se pudo validar tu llave" |
| `NN-CANCELED` | El usuario cerró el diálogo del navegador | (sin mensaje; vuelve a la pantalla) |
| `NN-NOT-SUPPORTED` | Navegador sin WebAuthn o sin el tipo pedido | "Tu navegador no permite esta opción" |

### Convenciones
- **`/v1`** es el prefijo de las rutas del backend nuevo (DEC-31): convive con las rutas actuales del prototipo mientras se migra y versiona el contrato de los SDK (un cambio incompatible sería `/v2`). No es un servidor aparte.
- JSON; errores `{ "code": "NN-…", "message": "…" }` con 4xx, nunca detalles internos ni 500 por errores FIDO.
- Formato WebAuthn estándar (`PublicKeyCredentialCreationOptions` / `RequestOptions`, base64url).
- **SDK web:** funciones sin UI + componentes opcionales; errores tipados con los códigos de arriba; no guarda nada en `localStorage`.
- **Textos:** español, sin tecnicismos para el usuario final.
- **Seguridad:** nada sensible en logs (tokens, `challenge`, atestación); TLS siempre; CORS solo a los orígenes del cliente.

### Formato de cada HU
Ficha · Historias · Decisiones · Precondiciones · Secuencia · Alcance por pieza · Estados · Errores · Casos límite · Criterios de aceptación · Fuera de alcance · Preguntas abiertas · Estado del prototipo.

---

## Modelo común (fase 2 · celular)

### Dos formas de entregar el móvil (DEC-23)
| | App Nok Nok Authenticator | SDK móvil en la app del cliente |
|---|---|---|
| Para quién | Cliente que solo tiene web | Cliente con app propia (o solo app: cliente B) |
| Vincular | QR que genera el sitio con `userToken` (HU-M1 A) | `registerDevice(userToken)` sin QR (HU-M1 B) |
| Aprobar la web | Push o QR (HU-F3/F4) | Igual |
| Entrar a la app | — | Passkey o llave (HU-F1/C1 en móvil) |
| Push | Canal de Nok Nok | Canal del cliente |

**Cada cliente usa una sola forma** (`mobile_mode`): si no tiene app, la app authenticator; si tiene app, el SDK. La app authenticator **usa el mismo SDK móvil**: se construyen en paralelo.

### Llave del dispositivo (DEC-24)
El celular aprueba con un par de llaves EC P-256 propio de cada cuenta, guardado en Keystore / Secure Enclave, **no exportable** y protegido con biometría o el PIN del equipo. No es una passkey: no se sincroniza y no depende de dominios. Un celular aprobador por usuario y cliente (DEC-16).

### Comunicación adicional
| Qué | Dónde |
|---|---|
| **Socket** `WS /v1/events?ticket=` | Solo navegador ↔ Nok Nok, mientras la web espera al celular (vincular o aprobar). Ticket de un uso, ligado a la solicitud y al origen |
| **Peticiones del celular** | Firmadas con la llave del dispositivo (`deviceId`, hora, firma) |
| **Push** | Solo `requestId` y texto genérico |
| **Resultado** | El mismo JWT firmado de la fase 1 (`DEVICE_LINKED`, `LOGIN` con `method: DEVICE`) |

### Entidades nuevas
`device` (llave pública, tipo de app, `pushToken`, `pushChannel`, estado) · `link_request` · `auth_request` (canal `QR`/`PUSH`, `challenge`, contexto, `nonce`, estado). Detalle en HU-M1 y HU-F3.


# Nok Nok · Definición de producto (versión del 10/12/2026, CONGELADA)

> ⚫ Copia histórica. La versión vigente es [`analisis_producto.md`](analisis_producto.md).

> 📸 **Foto del diagnóstico del 10/12/2026: no se actualiza.** Decisiones vigentes en [`decisiones.md`](decisiones.md); pendientes y estado en **Asana**; orden en [`plan_de_trabajo/`](plan_de_trabajo/README.md).

> ## 🔄 AVISO 11/12/2026: CAMBIÓ EL ENFOQUE. Varias secciones de esta foto ya no son el plan
> El producto pasó a **web primero** (DEC-18): el usuario, ya autenticado en el sitio del cliente, habilita **passkey o llave física**. El celular entra en una **fase 2** como **aprobador** de la web, con la app **Nok Nok Authenticator** (cliente sin app) o con el **SDK móvil** (cliente con app) (DEC-23).
>
> | Sección | Qué quedó superado | Dónde está lo vigente |
> |---|---|---|
> | §1 Qué es · §2 Funcionalidades | Centrado en el celular; F5 al final; C2 recuperación | [`hu/README.md`](hu/README.md) (fase 1: F1, C1, C3, C4 · fase 2: M1, F3, F4, M2; F5 integrada; C2 retirada) |
> | §5.1 RP ID | Modo B predeterminado | DEC-22: en la web, el dominio del cliente (modo A) |
> | §5.2 Arquitectura | Token de enrolamiento S2S, código canjeable, ECIES, aprobar con passkey, módulos `liveness`/`recovery` | DEC-19/20/21 (`userToken` firmado por el cliente y resultado firmado, sin WS ni S2S en la fase 1), DEC-24 (llave del dispositivo), DEC-28 (sin ECIES), DEC-31 (backend en `Web/nok-nok`, `/v1`) · diagramas [`00a` fase 1](../diagramas/00a_arquitectura_fase1_web.puml) y [`00b` fase 2](../diagramas/00b_arquitectura_fase2_celular.puml) |
> | §5.4 Mesa de control | SSO, roles, doble aprobación | DEC-30: panel de control simple, sin revisores (HU-C4) |
> | §5.5 Push | Canal por cliente | Por forma de entrega: app authenticator → Nok Nok; SDK → cliente (DEC-04) |
> | §6 Plan · §7 Decisiones | Hitos H0–H5 sobre el modelo móvil | Fases 1 (web) y 2 (celular); decisiones en [`decisiones.md`](decisiones.md) (DEC-01 a DEC-31) |
>
> **Siguen válidas como diagnóstico:** §3 (estado por capa), §4, §5.3 (deuda del prototipo), §8 y §9 (qué existe y qué corregir).


> ## ⚠️ NOTA IMPORTANTE: LO QUE EXISTE HOY ES UN PROTOTIPO
> **La app móvil (KMP), la web Fido2Bank, el API (`NokNokQA`) y la base de datos actuales son un prototipo** que sirvió para validar el concepto: enrolamiento con passkey, login por QR con cifrado ECIES, socket y push.
> **No son el producto final.** Los hallazgos de este documento (seguridad, configuración global, contraseña, tokens, base compartida, etc.) **no son fallas a corregir de inmediato**: se resuelven **por fases** conforme se construyen los SDK nativos, el SDK web, el backend multicliente y la mesa de control.
> El prototipo solo recibe los arreglos mínimos para seguir probando en QA. Lo que hay que corregir, **agrupado por componente y fase**, está en la [**sección 9**](#9-correcciones-por-componente-y-fase).

> Fechas: 09/12/2026 (rama `NokNokQA` del API) · 10/12/2026 (base de datos; sección 8; decisiones 2 a 7: sin contraseña, prueba de vida opcional, push con canal del cliente o de Nok Nok, vigencia 3 min configurable hasta 30 s, backend rediseñado multicliente, SDK y apps móviles nativos; sección 9).
> Fuentes: épica EP-001 y HU-001 a HU-005 (v1.0, jul–ago 2025), los 3 repos (móvil, web, API), la BD `dbellave` (solo lectura), el API de QA (`investigacion.iqsec.com.mx:8013`) y las pruebas en equipo del 02/12/2026.

## 1. Qué es el producto

**Nok Nok es un SDK (móvil y web) para que un tercero agregue autenticación FIDO2/WebAuthn sin rehacer su sistema de login.** El tercero conserva sus usuarios y su backend; integra el SDK y Nok Nok se encarga de las passkeys, la vinculación del celular, el QR, el push y las llaves físicas.

| Pieza | Para quién | Entregable |
|---|---|---|
| **SDK Android** | Apps Android del tercero | AAR en Kotlin, **nativo** (ver 5.2.1) |
| **SDK iOS** | Apps iOS del tercero | XCFramework/SPM en Swift, **nativo** (ver 5.2.1) |
| **SDK web** | Sitios del tercero | Paquete JS/TS (npm + script), sin depender del framework |
| **Servicio Nok Nok** | Backend del tercero | API + socket de eventos + push, **rediseñado multicliente desde el inicio** (decisión 6) |
| **Apps de referencia** | Demo/ventas y pruebas | App Android (Kotlin + Compose), app iOS (Swift + SwiftUI) y web Fido2Bank: consumen el SDK como lo haría un tercero. La app KMP actual sirve de puente hasta que existan |

La épica ya lo pedía: *"El SDK debe estar disponible en formato instalable (AAR para Android, framework para iOS) … documentación técnica … prototipo funcional"*. Hoy lo que existe son **apps** (móvil y web) que llaman directo al API; todavía **no hay SDK** separable.

## 2. Funcionalidades del producto

| # | Funcionalidad | Qué resuelve | HU | Estado global |
|---|---|---|---|---|
| **F1** | **Enrolamiento** | Alta del usuario y de su passkey en el dispositivo (correo + OTP, passkey, **prueba de vida opcional** por cliente; sin contraseña) | HU-001, HU-002 | 🟡 Funciona salvo la passkey en móvil (bloqueada por config del backend) |
| ~~F2~~ | ~~Inicio de sesión con contraseña~~ | **Retirada (10/12/2026): la contraseña es del tercero**, no de Nok Nok. Se puso en el desarrollo pero ya no se usará | — | ⚫ Fuera del producto |
| **F3** | **Inicio de sesión con QR** | **Exclusivo de web:** la web muestra un QR y el celular ya enrolado **solo lo aprueba** (no inicia sesión en el celular) | HU-003, HU-004 (QR) | 🟡 Funciona de punta a punta (web + aprobación desde Android e iOS); **falta seguridad** |
| **F4** | **Autorización de inicio de sesión con notificación push** | La web pide acceso y el celular lo aprueba o rechaza desde una notificación | HU-004 (push) | 🔴 No existe (solo hay el token FCM y un aviso de "enlazado") |
| **F5** | **Inicio de sesión con llave física FIDO2** | Acceso con YubiKey u otra llave (USB/NFC) | — (no está en las HU) | 🔴 No existe en las apps; el backend en teoría lo permite |

Complementarias (no cuentan entre las 5, pero el producto las necesita):

| | Funcionalidad | HU | Estado |
|---|---|---|---|
| C1 | **Inicio de sesión con passkey en el mismo dispositivo** (biometría local, sin QR) | Implícita en HU-003 | 🟡 Implementada en web y móvil; en móvil bloqueada por el rpId |
| C2 | **Recuperación de cuenta por OTP** | HU-005 | 🟡 API **lista** (`/Recovery/Start`, `VerifyCode`, `OptionsPassKey`, `RegisterPassKey`: nueva passkey + celular + JWT; en el backend nuevo, código de un solo uso), **falta desplegar**; faltan pantallas en web y móvil |
| C3 | **Gestión de dispositivos y passkeys** (listar, revocar) | — | 🟡 API `GetCredentials`/`DeleteCredential`; web tiene un switch de passkey; faltan dispositivos enlazados |
| C4 | **Mesa de control** (alta y configuración de clientes: modo A/B, RP ID, orígenes, apps) | — | ❌ Todo está en `appsettings`; cambiar requiere publicar |

## 3. Estado por funcionalidad en cada capa

Leyenda: ✅ hecho y probado · 🟡 parcial · ❌ no existe · ⛔ bloqueado

### F1 · Enrolamiento
| Capa | Estado | Detalle |
|---|---|---|
| API | 🟡 | `CreateIndentityWeb/Mobile`, `RegisterWeb/Mobile`, OTP (con límites anti abuso), `OptionsPassKey`, `RegisterPassKey`. El RP ID se resuelve por origen (`ResolveRpId`): móvil → `PassKey:Domain`, que en QA vale **`localhost`** → `RegisterPassKey` falla en Android e iOS. **Arreglo: `Domain = investigacion.iqsec.com.mx`** (la app no tiene que cambiar). Orígenes iOS/Android ya pasan (`loginQR/diagnostico/diagnostico_fido2.py`). Riesgo: `OptionsPassKey`/`RegisterPassKey` son públicos y aceptan cualquier `identityId` |
| Web | ✅ | Datos → OTP → passkey (WebAuthn del navegador, manda `origin`) → prueba de vida (YuNet/ONNX + comparación facial) → login |
| Móvil | ⛔ | Datos (con contraseña) → OTP (6 celdas, ya ajustado) → passkey (opcional) → prueba de vida (SDK antispoofing IQSEC) → Home. La passkey se crea en el teléfono pero el servidor la rechaza (rpId) |

**Contra las HU:** HU-002 pide la passkey **obligatoria**, ubicación obligatoria, elegir correo del dispositivo (5 min), un check "¿Habilitar Face-ID? → NO" y permisos de foto/video. HU-001 pide "Configurar más tarde" como único método. El desarrollo tomó otro camino: **contraseña + passkey opcional + prueba de vida**. Las HU de enrolamiento están desactualizadas.

### F2 · Inicio de sesión con contraseña — ⚫ RETIRADA (10/12/2026)
> La contraseña pertenece al login del tercero; Nok Nok no la pide ni la guarda. Lo que sigue describe lo que existe hoy y **se va a retirar** (ver 8.2-B).

| Capa | Estado | Detalle |
|---|---|---|
| API | ✅ | `LoginWeb`, `LoginMobile` (regresa `token`), `RecoverPassWord`, `Logout` |
| Web | 🟡 | Correo → identityId → contraseña. Guarda la sesión en `localStorage` (sin cookie de servidor) |
| Móvil | 🟡 | `LoginMobile` funciona; **el `token` se descarta** (la sesión vive solo en memoria) |

**Contra las HU:** las HU venden "sin contraseña"; este flujo no está documentado pero existe en todas las capas. El login con contraseña es el **del tercero** (su sistema actual); el SDK no lo implementa.

### F3 · Inicio de sesión con QR (exclusivo de web)
> La sesión se inicia **en la web**. El celular no inicia sesión con el QR: es el **aprobador** (escanea, verifica y firma con su passkey). Por eso en móvil el módulo se llama `qr-approval` y en web `qr-login`.

| Capa | Estado | Detalle |
|---|---|---|
| API | 🟡 | Existe el **enlace de dispositivo** (`LinkQr`, `ServerPublicKeys`, `ConfirmLink` + socket `:8016`): QR ECDSA P-256, 120 s, un solo uso, ECIES. Pero según el backend es para **ligar el celular a una web que ya inició sesión**, no un login: **el backend del login por QR (HU-003/004) no existe** y no tiene tarea. Hoy la web lo usa como login |
| Web | ✅ | `login-layout.ts`: LinkQr → QR → socket → al `LINKED` entra |
| Móvil | ✅ | Home → "Iniciar sesión en la web": lector (CameraX/ML Kit, AVFoundation), verificación de firma, ECIES (JCA / CryptoKit), token FCM. Probado de punta a punta en OnePlus (Android 13) e iPhone 12 (iOS 27.2) |

**Brechas de seguridad (críticas para vender como FIDO):**
1. **`ConfirmLink` no comprueba que el teléfono sea dueño de la cuenta del QR.** Cualquier teléfono con la app aprueba el login de cualquier correo. HU-004: *"solo se permitirá el acceso si el dispositivo móvil coincide con el que registró previamente"*.
2. **No hay firma FIDO en la aprobación.** HU-003/004 piden autenticar con biometría al aprobar; hoy el teléfono no firma nada con su passkey.
3. **La web no recibe una sesión del servidor**: al `LINKED` guarda `token = deviceId` en `localStorage`; se puede falsificar escribiendo esa llave.

**Contra las HU:** HU-004 pide confirmación "Autorizar" en el teléfono, alerta de "dispositivos de confianza", mostrar origen ("Solicitado por: navegador.exe"), expiración de **3 min** (hoy 120 s) y que el QR lleve un token ligado a sesión + dispositivo. HU-003 dice que el QR **no expira** y que debe leerse con la cámara nativa sin abrir la app (eso es FIDO *hybrid*/caBLE, que se descartó). Las HU se contradicen entre sí.

### F4 · Autorización con notificación push
| Capa | Estado | Detalle |
|---|---|---|
| API | ❌ | No hay servicio para "pedir aprobación por push" ni para aprobar/rechazar. El socket solo manda un push informativo al enlazar, **con el proyecto Firebase `demollaveesttal`**, distinto al de las apps (`journey-comercial`) → no llega. Falta servicio para actualizar el token push |
| Web | ❌ | HU-004: "Autenticación en curso… se ha enviado una notificación push" + cuenta regresiva de 3 min + botón alterno "generar QR" |
| Móvil | 🟡 | Firebase integrado en Android e iOS (token precargado, `onNewToken`, permiso, notificación en primer plano). Falta la pantalla Aceptar/Rechazar con biometría |

Reutiliza casi todo F3: dispositivo registrado (`ConfirmLink`), socket hacia la web y aprobación en el teléfono. Lo nuevo es el disparador (push en vez de QR) y la firma con passkey al aprobar.

### F5 · Llave física FIDO2
| Capa | Estado | Detalle |
|---|---|---|
| API | 🟡 | Fido2NetLib no restringe el tipo de autenticador (`AuthenticatorSelection` sin `attachment`) y guarda el AAGUID. Sin probar con llaves reales; sin verificación de atestación (MDS de FIDO Alliance) para limitar modelos |
| Web | ❌ | El navegador ya soporta llaves (USB/NFC) vía WebAuthn; falta la opción en la UI y que el rpId coincida con el dominio de la web |
| Móvil | ❌ | La app fuerza el autenticador de plataforma. Para llaves: Android Credential Manager con llave de seguridad (NFC/USB); iOS `ASAuthorizationSecurityKeyPublicKeyCredentialProvider` |

Requisito: llaves FIDO2 con PIN (el servidor exige *resident key* y *user verification*).

## 4. Diferencias generales entre HU y desarrollo

| Tema | HU (ago 2025) | Desarrollo actual (dic 2026) |
|---|---|---|
| Producto | "Aplicación" + SDK en criterios de la épica | Apps web y móvil; SDK aún no separado |
| Contraseña | Sin contraseña | Contraseña en el registro y login → **se retira** (decisión 2) |
| Passkey en registro | Obligatoria (HU-002) | Opcional |
| Prueba de vida | No aparece | Paso del registro (web y móvil) → **opcional** por cliente (decisión 3) |
| Login QR | QR con token sesión+dispositivo+biometría, 3 min, "Autorizar" | QR firmado (ECDSA) + ECIES, 120 s, sin "Autorizar", sin firma de passkey |
| Push | Push primero, QR como alterno | No existe |
| Llave física | No aparece | No existe (pero está en la propuesta comercial) |
| Ubicación | Obligatoria (HU-002, HU-004) | Se pide pero no bloquea |

**Recomendación:** no actualizar las HU una por una; reescribirlas **por funcionalidad (F1–F5)** a partir de este documento, con criterios de aceptación para el SDK (API pública, eventos, errores) y para las apps de referencia (pantallas).

## 5. Qué implica convertirlo en SDK

### 5.1 Modelo de RP ID (dominio de las passkeys) — ✅ DECIDIDO 09/12/2026: se soportan ambos
Una passkey queda ligada a **un dominio** (RP ID). Nok Nok soporta **los dos modelos, configurables por cliente (tenant)**; **B es el predeterminado**.

| | **A · Dominio del cliente** | **B · Dominio de Nok Nok** (predeterminado) |
|---|---|---|
| RP ID | `banco.com` | `auth.noknok…` (hoy `investigacion.iqsec.com.mx`) |
| Qué publica el cliente | `assetlinks.json` y `apple-app-site-association` en **su** dominio | Nada |
| Qué hace Nok Nok | Guarda su RP ID, orígenes y apps | **Agrega al cliente** en **nuestros** `assetlinks.json`, `apple-app-site-association` y `/.well-known/webauthn` |
| App móvil del cliente | Passkeys nativas de su dominio | Passkeys nativas de nuestro dominio (hoy así funciona la app Nok Nok) |
| Web del cliente | WebAuthn nativo en su dominio | QR/push (cualquier web), página alojada por Nok Nok (estilo OIDC) o *Related Origin Requests* (Chrome/Edge 128+, Safari 18+; pocos dominios por RP ID: no escala) |
| Usuario ve en su gestor | "banco.com" | "noknok…" |
| Para quién | Clientes grandes que quieren su marca | Arranque rápido, clientes chicos, app de referencia |

**Implementación:**
```
tenant
├─ modo:    PROPIO (A) | NOKNOK (B)
├─ rpId:    banco.com (A)  |  auth.noknok… (B)
├─ origins: https://banco.com, android:apk-key-hash:…, https://…
└─ apps:    paquete + hash Android · TeamID.bundle iOS
```
- El backend ya resuelve el RP ID por origen (`ConfigPassKey.ResolveRpId`); hay que pasar de la configuración global (`PassKey:Domain/Origins`) a la **tabla de tenants**.
- En B, los `.well-known` de Nok Nok se **generan desde la tabla de tenants** (servidos por el API, no archivos fijos). Ojo: Apple y Google cachean estos archivos (horas), el alta no es instantánea.
- El SDK no cambia: se configura con el identificador del tenant (`apiKey` público) y usa el `rp.id` que regresa el servidor.
- La configuración de tenants se administra desde la **mesa de control** (sección 5.4).

### 5.2 Arquitectura propuesta (actualizada 10/12/2026: SDK móviles nativos, backend multicliente)

#### Vista general
```
 ┌──────────────────────── LADO DEL TERCERO (cliente) ────────────────────────┐
 │                                                                            │
 │  App Android            App iOS               Web                          │
 │  └─ SDK Android         └─ SDK iOS            └─ SDK web                   │
 │     (Kotlin, AAR)          (Swift, SPM)          (TypeScript, npm)          │
 │                                                                            │
 │  Backend del tercero (su login y sus usuarios)                             │
 │  ├─ pide el token de enrolamiento (servidor a servidor)                    │
 │  └─ canjea el código de un solo uso y crea SU sesión                       │
 └───────────────┬───────────────────────────────┬────────────────────────────┘
                 │ HTTPS (/v1, X-NokNok-Client)  │ HTTPS servidor a servidor
 ┌───────────────▼───────────────────────────────▼────────────────────────────┐
 │                        SERVICIO NOK NOK (multicliente)                     │
 │  API /v1 ─ enrolamiento · passkeys (FIDO2) · login QR · push · canje       │
 │  Socket de eventos (QR y push hacia la web)                                │
 │  Envío de push ─ canal del cliente o de Nok Nok (5.5)                      │
 │  .well-known dinámicos (assetlinks, apple-app-site-association, webauthn)  │
 │  Base propia (clientId en todo) · Bóveda de secretos                       │
 │  OTP ─ mesa_configuracion / Fielnet (lectura, se queda: Fielnet tarifica)  │
 ├────────────────────────────────────────────────────────────────────────────┤
 │  Mesa de control (privada, sin internet) ─ alta y configuración de clientes│
 └────────────────────────────────────────────────────────────────────────────┘
```

#### Módulos de los SDK
Los tres SDK comparten **nombres de módulos y de funciones** (contrato común); cada uno se implementa con la tecnología nativa de su plataforma.

| Módulo | Funcionalidad | SDK Android (Kotlin) | SDK iOS (Swift) | SDK web (TS) |
|---|---|---|---|---|
| `core` | Configuración (`clientId`, entorno), red, almacenamiento seguro, `deviceId` | OkHttp/Ktor, Keystore | URLSession, Keychain | `fetch`; sin almacenamiento de sesión |
| `enrollment` | F1: alta con token de enrolamiento + passkey | Credential Manager | AuthenticationServices | WebAuthn `create` |
| `liveness` (opcional, por cliente) | Prueba de vida en el enrolamiento | SDK antispoofing IQSEC | SDK antispoofing IQSEC | YuNet / ONNX |
| `passkey-login` | C1: login con passkey en el mismo dispositivo | Credential Manager | AuthenticationServices | WebAuthn `get` |
| `qr-approval` / `qr-login` | F3 (**login exclusivo de web**): el móvil escanea y **aprueba** con su passkey; la web muestra el QR y espera | CameraX + ML Kit, JCA (ECIES) | AVFoundation, CryptoKit (ECIES) | QR + socket, regenera al vencer |
| `push-approval` / `push-login` | F4: el móvil aprueba desde la notificación; la web espera | FCM (`setPushToken`/`handlePush` o app Firebase `noknok`) | FCM + APNs (igual) | Cuenta regresiva + alternativa QR |
| `security-key` | F5: llave física | Credential Manager (NFC/USB) | `ASAuthorizationSecurityKey…` | WebAuthn `cross-platform` |
| `ui` (opcional) | Pantallas por defecto | Jetpack Compose | SwiftUI | Web components |

- **API sin UI + UI opcional:** el tercero puede usar solo funciones (`enroll()`, `loginWithPasskey()`, `approveQr(texto)`…) o las pantallas por defecto.
- **Resultado de cada login:** el SDK entrega a la app o web del tercero un **código de un solo uso**; su backend lo canjea (D4 de `mvp_multicliente.md`). Ningún SDK guarda sesión; en móvil solo se guarda el `deviceId`.
- **Contrato común:** funciones, eventos y errores con el mismo nombre en Kotlin, Swift y TypeScript; DTOs desde el OpenAPI del API; **vectores de prueba compartidos** (firma ECDSA, ECIES, parseo del QR) que corren en las tres plataformas.

#### De dónde sale cada SDK
| SDK | Base | Qué se reutiliza del prototipo |
|---|---|---|
| Android | Código Kotlin de la app KMP (MVVM + Clean) | `EnlazarDispositivo`, `NOK_EnlaceCrypto` (JCA), lector CameraX + ML Kit, push y passkey: pasan casi tal cual a una librería Android |
| iOS | Nuevo en Swift | `IOSEnlaceCrypto` (CryptoKit), Firebase y push de `iOSSdkBridge.swift`; el resto se reescribe con el Kotlin y sus pruebas como guía |
| Web | Nuevo paquete TS | Lógica de WebAuthn, QR y socket de Fido2Bank, sacada de Angular |

#### Apps de referencia
App Android (Compose), app iOS (SwiftUI) y web Fido2Bank, construidas **sobre los SDK** como lo haría un tercero. El BFF de Fido2Bank hace de "backend del tercero" (canjea el código y crea la cookie). La app KMP queda como puente hasta que existan.

#### 5.2.1 SDK y apps móviles nativos — ✅ DECIDIDO 10/12/2026
**Android en Kotlin y iOS en Swift, tanto los SDK como las apps de referencia**, con un mismo contrato. Responsables: Alberto (Android) y Luis Vega (iOS). La app KMP actual se mantiene **solo como puente** (pruebas contra QA y demo) hasta que las apps nativas sobre los SDK la reemplacen; no se le agregan funcionalidades nuevas ni se continúa su reestructura por paquetes (fase 2).

Por qué (comparación que llevó a la decisión):

| Criterio | KMP (núcleo compartido) | Nativo ⭐ |
|---|---|---|
| Lo que se compartiría | En `commonMain`, `data` + `domain` suman unas 2,150 líneas: red, DTOs y orquestación. Lo demás (2,800 líneas de `presentation`) es UI de la app y no va en un SDK sin UI | Se duplican esas ~2,000 líneas, cubiertas por un contrato y vectores de prueba comunes |
| Lo que ya es nativo | Passkeys (Credential Manager / AuthenticationServices), cifrado (JCA / CryptoKit), cámara, push, Keystore/Keychain, prueba de vida: hoy en iOS ya se resuelven con bridges en Swift | Igual, sin bridges |
| Para el integrador iOS | XCFramework con el runtime de Kotlin/Native (más MB), API expuesta por Objective-C, `suspend`/`Flow` incómodos en Swift, choques si el cliente ya usa otro framework KMP | API Swift idiomática (`async/await`), SPM, binario chico |
| Equipo | Luis (iOS) tendría que mantener Kotlin | Cada quien en su plataforma: Alberto → Android, Luis → iOS |
| Riesgo | Que las dos plataformas se desalineen menos | Que se desalineen. Se mitiga con: contrato común (OpenAPI del API + interfaz pública del SDK), **vectores de prueba compartidos** (ya existen para ECIES/firma, generados en Python) y pruebas de punta a punta contra QA |

**Qué se reutiliza de lo que ya hay:**
- **Android:** casi todo pasa a un módulo `library` en Kotlin: `domain`, `data` (Ktor o OkHttp), `NOK_EnlaceCrypto` (JCA), el lector (CameraX + ML Kit), el push y el passkey. Se quita Compose Multiplatform y la UI opcional queda en Compose de Android.
- **iOS:** se reutiliza directo el Swift que ya existe en `iOSSdkBridge.swift` (`IOSEnlaceCrypto` con CryptoKit, Firebase, push). El lector (AVFoundation), la red, los modelos y el caso de uso `EnlazarDispositivo` se reescriben en Swift usando como guía el código Kotlin y sus pruebas.
- **Ambos:** los mismos vectores de prueba y los mismos casos de `EnlazarDispositivoTest`.
- **Apps de referencia:** Android reutiliza las pantallas de Compose de la app KMP (son Compose, cambian poco); iOS las rehace en SwiftUI siguiendo el Figma.

**Cómo se mantienen alineados:**
1. **Contrato del SDK** (en este directorio): funciones, eventos y errores con el mismo nombre en Kotlin y Swift.
2. **OpenAPI del API** como fuente única de DTOs.
3. **Vectores de prueba compartidos** (firma ECDSA, ECIES, parseo del QR) que corren en las dos plataformas.
4. **Pruebas de punta a punta** contra QA para cada versión.
5. Misma versión semántica y notas de cambio para los dos SDK.

### 5.3 Lo que hay que corregir antes (deuda que el SDK heredaría)
| Prioridad | Tema | Capa |
|---|---|---|
| ✅ | Repo del API actualizado: rama `NokNokQA` (09/12) | API |
| 🔴 | **Backend del login por QR** (HU-003/004): no existe; hoy se reutiliza el enlace de dispositivo | API |
| 🔴 | **Ningún endpoint exige el JWT** (`[Authorize]` no se usa; `AddJwtBearer` configurado sin efecto) | API |
| 🔴 | `OptionsPassKey`/`RegisterPassKey` públicos con cualquier `identityId`; `LinkQr` con `identityId` en el body (API actual: debe salir del JWT; backend nuevo: de la firma de passkey) | API |
| 🟠 | **El API corre como superusuario (`app_dbellave`) de `dbellave`, base compartida con 34 esquemas de otros productos.** **Se queda así en Dev** (decisión 10/12); anotación: QA/producción y el backend nuevo usan un **usuario dedicado** con permisos limitados a sus esquemas. Rotar la contraseña (está en git y en el chat) | BD |
| ℹ️ | **Dependencia de otro producto:** la configuración del OTP (modo desarrollo/real, Fielnet) se lee de `mesa_configuracion.transformar_parametros()`. **se queda** (decisión 10/12): Fielnet es quien tarifica el envío de OTP. El backend nuevo, aunque tenga base propia, necesita leer esa función (usuario de solo lectura con permiso únicamente sobre ella) | API + BD |
| 🟠 | Esquema sin `tenant` (`users.email` único global), passkey sin `deviceid`/RP ID/tipo de autenticador, `credentialid` sin índice único. Detalle: `../nok-nok-api/base_de_datos.md` | BD |
| 🔴 | `PassKey:Domain` = `investigacion.iqsec.com.mx` en QA (un cambio de configuración) | API |
| 🔴 | `ConfirmLink` debe validar que el teléfono es de la cuenta: **firma de passkey** sobre el challenge del QR (sin JWT de sesión, D13 de `mvp_multicliente.md`) | API + móvil |
| 🔴 | Al aprobar el QR, la web recibe un **código de un solo uso** que el backend del tercero canjea con el API y con el que crea su propia sesión (cookie HttpOnly), no `token = deviceId` en `localStorage` | API + web |
| 🔴 | Secretos fuera de git: `appsettings.json` del API sigue versionado en `NokNokQA` (contraseña de enero en el historial: rotar); llave privada `certs/` de la web (ya excluida) | API + web |
| 🟠 | Errores sin detalles internos (hoy salen tablas/constraints de PostgreSQL) y validaciones FIDO2 como 400, no 500 | API |
| 🟠 | Hoy: un solo proyecto Firebase entre backend y apps (no coinciden); servicio para actualizar el token push. Producto: canal por cliente (5.5) | API + móvil |
| 🟠 | Guardar `deviceId` (y el token push pendiente) en Keystore/Keychain; sin sesión que guardar (D13) | Móvil |
| 🟠 | QA estable: hoy la base de datos cambia y desaparecen las cuentas de prueba | Infra |
| 🟡 | Credenciales de prueba de vida dentro de la app (BuildConfig/Info.plist) | Móvil + backend |

### 5.4 Mesa de control (administración de clientes)
Para soportar A y B por cliente sin publicar, el producto necesita una **mesa de control separada y privada** (no endpoints de admin en el API público): SSO + llaves FIDO2, roles, doble aprobación de cambios de seguridad, verificación de propiedad de dominio, auditoría inmutable, propagación sin redespliegue (`pg_notify` + caché) y secretos en bóveda/HSM (Azure Key Vault / Managed HSM, AWS KMS/CloudHSM o HashiCorp Vault). Alternativas y controles: [`mesa_de_control.md`](mesa_de_control.md); HU: [`hu/HU-C4-mesa-de-control.md`](hu/HU-C4-mesa-de-control.md).

### 5.5 Canal de push — ✅ DECIDIDO 10/12/2026: se soportan los dos, por cliente
| | **Canal del cliente** | **Canal de Nok Nok** |
|---|---|---|
| Proyecto Firebase | El del cliente (su app ya lo usa) | El de Nok Nok; se da de alta la app del cliente (paquete Android, bundle iOS) |
| Qué entrega el cliente | Credencial de servidor (cuenta de servicio) de **su** Firebase → bóveda; en `client_config` solo la referencia | Para iOS, su **llave APNs (.p8, Key ID, Team ID)**: Apple solo entrega push a una app con la llave de **su** equipo. En Android, nada |
| En la app del cliente | Su `FirebaseMessagingService` / `AppDelegate` recibe el mensaje y se lo pasa al SDK (`NokNok.handlePush(data)`); le entrega el token (`NokNok.setPushToken`) | El SDK inicia una app Firebase **secundaria** con nombre propio (`noknok`) para no chocar con la del cliente; en iOS sigue haciendo falta reenviar el token APNs y las notificaciones al SDK |
| Ventajas | Sin conflictos con su Firebase; el cliente controla su canal | Arranque rápido; el cliente no configura servidor |
| Riesgos | Gestionar credenciales de terceros (bóveda, rotación) | Custodiar llaves APNs de terceros; cuota y reputación compartidas en un proyecto |

- El API elige el canal por cliente (`client_config.push_channel = CLIENTE | NOKNOK`) y envía con la credencial que corresponda (bóveda).
- En los dos casos el contenido del push **no lleva datos sensibles**: solo un identificador de la solicitud; el SDK consulta el detalle al API y la aprobación se firma con la passkey.
- Las dos rutas comparten el mismo contrato del SDK; para el cliente solo cambia la configuración.

## 6. Plan sugerido (actualizado 10/12/2026: backend multicliente y SDK nativos)

> El detalle por componente, con tareas, está en [`plan_de_trabajo/`](plan_de_trabajo/README.md).

| Fase | Objetivo | Backend (Eduardo) | SDK Android / iOS (Alberto / Luis) | SDK web (René) | Sale cuando… |
|---|---|---|---|---|---|
| **0 · Prototipo estable** | Seguir probando en QA | `PassKey:Domain`, Firebase, `[Authorize]`, `ConfirmLink`, `Recovery` en QA | App KMP como puente; commit; llave APNs | Fido2Bank a GitLab sin secretos | Passkey, QR y push de punta a punta en QA |
| **1 · Contratos** | Definir antes de construir | Diseño del backend **multicliente** (stack, modelo con `clientId`, base propia), OpenAPI `/v1` | Contrato común del SDK (mismos nombres en Kotlin y Swift), vectores de prueba | Contrato del SDK web | Contratos aprobados por el equipo |
| **2 · Núcleo** | Enrolamiento + passkey sobre el backend nuevo | Base propia, tablas de cliente, token de enrolamiento, F1/C1, código de un solo uso y canje, `.well-known` dinámicos | **Migración a SDK nativos:** librería Kotlin desde el código KMP; paquete Swift nuevo. `core`, `enrollment`, `passkey-login`, `liveness` | Paquete npm sin Angular: `core`, `webauthn`, `liveness` | F1 y C1 con 2 clientes aislados en las 3 plataformas |
| **3 · QR seguro → MVP** | Login web por QR y cliente piloto | Login QR con firma de passkey, socket multicliente, alta del piloto por script | `qr-approval`, apps de referencia nativas (Compose / SwiftUI), AAR y SPM internos | `qr-login`, Fido2Bank BFF canjea el código (cookie) | **Cliente piloto operando en QA** |
| **4 · 1.0** | Venta abierta | Push (F4) por canal del cliente o de Nok Nok, C2, C3, certificación FIDO2, pentest; retirar el API prototipo | `push-approval`, Play Integrity / App Attest; retirar la app KMP | `push-login`, Fido2Bank sobre el SDK | Venta abierta |
| **5 · Después** | Ampliación | F5 llave física, modo A | `security-key` | `security-key`, modo A | — |

Mesa de control (Eduardo): esquema de configuración en la fase 1, **mínima por script** con auditoría en las fases 2–3 y **consola** en la fase 4.

## Equipo
Eduardo Hernández (API y socket) · René / Lisardo Rene Morgado (web, SDK web) · José Alberto Marín (Android, SDK Android) · Luis Vega (iOS, SDK iOS). Mesa de control: Eduardo. Tareas en Asana "Producto NokNok - Certificación Fido 2".

## 7. Decisiones
1. ~~Modelo de rpId~~ ✅ **Decidido (09/12): ambos, por tenant; B predeterminado** (sección 5.1).
2. ~~Contraseña~~ ✅ **Decidido (10/12): no es parte del producto.** Es del tercero; F2 se retira y el SDK no pide ni guarda contraseñas.
3. ~~Prueba de vida~~ ✅ **Decidido (10/12): opcional.** Paso del enrolamiento que cada cliente activa o no (`client_config`); en los SDK va como módulo aparte para no cargar su peso a quien no la use.
4. ~~Push~~ ✅ **Decidido (10/12): las dos opciones, por cliente** — canal del cliente (su Firebase) o canal que configura y proporciona Nok Nok (sección 5.5).
5. ~~Expiración del QR/push~~ ✅ **Decidido (10/12): la de la HU (3 min) como base, configurable por cliente con mínimo de 30 s** (`client_config.qr_ttl` / `push_ttl`). Notas:
   - **QR a 30 s:** viable si la web **regenera el QR sola** al vencer (sin que el usuario recargue); reduce la ventana para reenviar o fotografiar el QR.
   - **Push a 30 s:** ajustado; el usuario tiene que ver la notificación, desbloquear y aprobar con biometría, y el push puede tardar segundos. Sugerencia: no bajar de 60 s en push.
   - Hoy el backend usa 120 s para el QR (`DeviceLink`): cambiar a 180 s como base.
6. ~~Backend del SDK~~ ✅ **Decidido (10/12): se rediseña para soportar multicliente.** Consecuencias:
   - El cliente (`clientId`) es parte del modelo desde el inicio: cada tabla, cada consulta, cada token y cada configuración lo llevan.
   - El API actual (`NokNokQA`) queda como **puente**, igual que la app KMP: se usa para QA y demos y solo recibe los arreglos de seguridad urgentes (autorización, `ConfirmLink`, `PassKey:Domain`; el superusuario se queda en Dev con la anotación del usuario dedicado). No se le agrega multicliente.
   - **Base propia** de Nok Nok (no `dbellave` compartida), con migraciones versionadas y usuario sin superusuario.
   - Se conserva lo que ya funciona como **referencia de comportamiento**: validación FIDO2, enlace ECIES (formato del QR, firma y cifrado, con sus vectores de prueba), socket + `pg_notify`, recuperación.
   - Por definir: tecnología (seguir en .NET 8 es lo natural por el equipo y Fido2NetLib), despliegue fuera de IIS (contenedores) y si el socket queda como servicio aparte.
7. ~~Tecnología móvil~~ ✅ **Decidido (10/12): nativo** — SDK y apps de referencia en Kotlin (Android) y Swift (iOS) (sección 5.2.1).

## 8. Qué falta para el producto final (10/12/2026, con las 4 piezas revisadas)

Ya se conocen todas las partes: **app móvil** (KMP, puente hasta las apps nativas), **web** (Fido2Bank), **API + socket** (.NET, rama `NokNokQA`, puente hasta el backend rediseñado) y **base de datos** (`dbellave`, esquemas `autenticacion` y `websocket`). Lo que sigue es la brecha entre lo que existe y un SDK que un tercero pueda contratar e integrar.

### 8.1 Cómo están las piezas hoy
| Pieza | Qué hay | Qué le falta para ser producto |
|---|---|---|
| **App móvil** (KMP, puente) | Enrolamiento, login con contraseña (se retira), passkey (bloqueada por `Domain`), aprobación del QR (Android + iOS), Firebase, MVVM + Clean, seguridad fase 1 | SDK nativos Android (Kotlin) e iOS (Swift) y apps de referencia nativas; `deviceId` en Keystore/Keychain; aprobación con firma de passkey; push Aceptar/Rechazar; llave física |
| **Web** (NestJS BFF + Angular) | Enrolamiento con passkey y prueba de vida, login con contraseña (se retira) y con QR | Sesión emitida por el servidor (hoy `localStorage`); SDK JS independiente del framework; espera de push; llave física; CORS cerrado |
| **API + socket** (.NET 8, IIS; puente) | Identidad, usuarios, OTP, passkeys (Fido2NetLib), enlace de dispositivo ECIES, recuperación (sin desplegar) | **Rediseño multicliente** (decisión 6): tenant en todo el modelo, backend del login por QR y del push, endpoints protegidos, errores limpios, secretos en bóveda, portabilidad fuera de Windows |
| **Base de datos** | 10 tablas propias sin datos semilla, 28 funciones, 1 trigger; solo depende de `uuid-ossp` | Tenant, passkey ↔ dispositivo/RP ID/tipo, índices, limpieza; **base o rol propio** (hoy superusuario en una base de 34 esquemas) |
| **Configuración** | `appsettings` global + `mesa_configuracion` (de otro producto; se queda para el OTP/Fielnet) + `.well-known` fijos en IIS | Mesa de control propia con configuración por tenant (el OTP sigue en `mesa_configuracion`) |

### 8.2 Lo que falta, por bloque

**A. Definición y contrato (bloquea todo lo demás)**
- [x] Decisiones de la sección 7 resueltas (10/12).
- [ ] **Sin contraseña, el ancla de confianza es el tercero:** definir cómo inicia el enrolamiento. Propuesta: el backend del tercero (ya autenticó al usuario con su login) llama al API de servidor a servidor con su `externalUserId` y recibe un **token de enrolamiento** de un solo uso que el SDK usa para crear la passkey. Pregunta: ¿Nok Nok sigue pidiendo correo + OTP, o confía en el tercero y el OTP queda solo para recuperación?
- [ ] **Contrato público del SDK** móvil y web: funciones, eventos, errores tipados, configuración (`tenantId`/`apiKey`, entorno).
- [ ] **Contrato del API para terceros** (versionado `/v1`, autenticación servidor a servidor del cliente, webhooks de eventos: "usuario enrolado", "login aprobado").
- [ ] **Cómo se integra con el login del tercero:** el tercero conserva sus usuarios; vínculo `usuario del tercero ↔ identidad Nok Nok` (`externalUserId`); al terminar, su backend canjea un **código de un solo uso** (D4 de `mvp_multicliente.md`).
- [ ] HU-C1 y HU-C3 (pendientes de escribir).

**B. Servicio (API + socket) — backend rediseñado**
- [ ] Diseño del nuevo backend: modelo de datos con `clientId`, contrato OpenAPI `/v1`, autenticación del cliente (servidor a servidor y SDK), tokens, despliegue en contenedores.
- [ ] Plan de convivencia: el API actual sigue en QA hasta que el nuevo cubra F1, C1 y F3.
- [ ] **Multi-tenant:** `tenantId` en cada petición, RP ID/orígenes/apps por tenant (`ResolveRpId` desde la tabla), `.well-known` dinámicos (modo B).
- [ ] **Login por QR real** (F3): aprobación ligada al dueño de la cuenta, con firma de passkey **en el teléfono** (Credential Manager en Android / AuthenticationServices en iOS) y **código de un solo uso** para la web, que el backend del tercero canjea para crear su sesión.
- [ ] **Push de aprobación** (F4): crear solicitud, notificar, aprobar/rechazar con firma, cancelar por tiempo; actualización del token push; **envío por canal del cliente o de Nok Nok** según `client_config` (5.5), credenciales en bóveda.
- [ ] **Llave física** (F5): permitir `cross-platform`, `transports`, atestación y metadatos (MDS3) para listas de modelos permitidos.
- [ ] **Retirar la contraseña:** `LoginWeb`, `LoginMobile`, `RecoverPassWord`, `update_password_by_identityid`, contraseña en `RegisterWeb/Mobile` y en `Recovery/RegisterPassKey`; columnas `users.password*` quedan sin uso (borrarlas después de migrar). La sesión del teléfono pasa a salir del login con passkey (C1).
- [ ] **Autorización (API actual, puente):** ningún endpoint tiene `[Authorize]` (el JWT se emite pero no se exige); JWT de 2 min solo con `jti`.
- [ ] **Autorización (backend nuevo), sin JWT de sesión** (D13): token de enrolamiento (D10), firma de passkey en login y aprobaciones, código de un solo uso canjeado por el backend del tercero (D4); token push actualizado en el siguiente uso de la passkey (D14).
- [ ] **Seguridad:** proteger `OptionsPassKey`/`RegisterPassKey` y `LinkQr` (la identidad no sale del body: token de enrolamiento o firma de passkey); `GetIdentityIdByEmail` sin revelar cuentas; errores sin detalles de PostgreSQL; fallas FIDO2 como 400; límites de peticiones por tenant.
- [x] ~~Desacoplar el OTP de `mesa_configuracion`/Fielnet~~ → **se queda** (decisión 10/12): Fielnet es quien tarifica el envío de OTP. Pendiente solo: que el backend nuevo lo lea con un usuario de solo lectura limitado a `mesa_configuracion.transformar_parametros()`.
- [ ] **Secretos:** `appsettings.json` fuera de git; cadenas de conexión, cuentas de Firebase y llaves del QR en bóveda; rotar la contraseña expuesta.
- [ ] **Portabilidad:** las llaves del QR hoy están en el almacén de Windows (CNG); `ServerKeyService` ya acepta PEM, así que en contenedores/Linux basta con PEM desde bóveda (o HSM con firma remota).
- [ ] Desplegar recuperación (C2) y servicios de gestión de dispositivos (C3: listar, renombrar, revocar).

**C. Datos**
- [ ] **Base propia de Nok Nok** con **usuario dedicado** de permisos limitados (sin superusuario ni DDL en tiempo de ejecución). En Dev, por ahora, sigue el superusuario (10/12).
- [ ] Migraciones versionadas con reversa (hoy scripts sueltos aplicados a mano).
- [ ] Tablas nuevas: `tenant`, `tenant_origin`, `tenant_app`, `tenant_config`, `audit_log`; columnas `tenantid` (correo único **por tenant**), `fido2credentials.deviceid / rpid / authenticator_type / transports`; índice único en `credentialid`.
- [ ] Limpieza de `challenges`, sesiones de enlace y eventos de socket vencidos; política de retención.
- [ ] Datos personales: cifrado en reposo, respaldos cifrados, borrado de cuenta (derecho ARCO).

**D. SDK móviles (nativos: Android/Kotlin · iOS/Swift)**
- [ ] Contrato común del SDK (funciones, eventos, errores) antes de empezar los dos.
- [ ] Módulos `core`, `enrollment`, `passkey-login`, `qr-approval`, `push-approval`, `security-key`, `ui` (opcional).
- [ ] Publicación: AAR en Maven privado (Android) y XCFramework/SPM (iOS); versionado semántico; tamaño controlado (prueba de vida **opcional**, como módulo aparte: `liveness`).
- [ ] `deviceId` en Keystore/Keychain (no hay sesión que guardar); el SDK entrega el código de un solo uso a la app del tercero; atestación del dispositivo (Play Integrity / App Attest) para enlazar.
- [ ] Sacar del binario las credenciales de prueba de vida.
- [ ] Apps de referencia nativas (Android Compose, iOS SwiftUI) sobre los SDK; retirar la app KMP.

**E. SDK web**
- [ ] Paquete npm + script (sin depender de Angular): `webauthn`, `qr-login`, `push-login`, `ui` (web components).
- [ ] Código de un solo uso que el backend del tercero canjea y con el que crea su sesión (cookie `HttpOnly; Secure; SameSite`); en la web de referencia lo hace su BFF.
- [ ] Modo B: página alojada de Nok Nok y/o Related Origin Requests.

**F. Mesa de control (C4)**
- [ ] Servicio privado separado (SSO + FIDO2, roles, doble aprobación, verificación de dominio, auditoría, versionado) — `mesa_de_control.md`.

**G. Operación**
- [ ] **Ambientes separados** Dev / QA / Prod con bases, llaves y proyectos Firebase distintos (hoy Dev = QA y la base cambia).
- [ ] CI/CD de las 4 piezas (hoy publicaciones manuales en IIS `publishNN`), pruebas automáticas e integración de punta a punta.
- [ ] Observabilidad: logs estructurados sin datos sensibles, métricas por tenant, alertas.
- [ ] Respaldo/recuperación y alta disponibilidad del API, el socket (estado en `pg_notify`) y la base.

**H. Certificación y cumplimiento**
- [ ] **Certificación FIDO2 Server** (FIDO Alliance): pasar las herramientas de conformidad; exige atestación y MDS3.
- [ ] Prueba de penetración externa antes del primer cliente.
- [ ] Aviso de privacidad, tratamiento de biométricos (prueba de vida) y contratos de encargado de datos con los clientes.

**I. Para el tercero (entregable comercial)**
- [ ] Guía de integración (móvil, web, backend), referencia del API, ejemplos y apps de referencia construidas **sobre el SDK**.
- [ ] Ambiente sandbox por cliente, alta de tenant y llaves de prueba.
- [ ] Política de versiones, soporte y SLA.

### 8.3 Cortes sugeridos
| Corte | Incluye | Para qué |
|---|---|---|
| **MVP (primer cliente piloto)** | A completo · B: multi-tenant, F1, C1, F3 seguro, seguridad, secretos · C: rol propio, tenant, migraciones · D/E: núcleo + F1/C1/F3 · G: ambientes separados · mesa de control mínima (configuración por SQL revisado + auditoría) | Un cliente en modo B con login por QR y passkey |
| **Versión 1.0** | MVP + F4 push + C2 + C3 + mesa de control completa + certificación FIDO2 + pentest + documentación | Venta abierta |
| **Después** | F5 llave física con atestación, modo A en autoservicio, portal de clientes | Clientes financieros / marca propia |

## 9. Correcciones por componente y fase

> **Recordatorio:** todo lo de abajo parte de un **prototipo**. Cada componente corrige lo suyo en la fase que le toca; nada de esto bloquea seguir probando el prototipo en QA.
>
> **Fases:** **P** = prototipo actual (solo arreglos mínimos para probar) · **MVP** = primer cliente piloto · **1.0** = venta abierta · **Después** = clientes financieros / marca propia.
> **Responsables:** API y base de datos → Eduardo · SDK web → René · SDK Android → Alberto · SDK iOS → Luis Vega · Mesa de control → Eduardo.

### 9.1 API (backend) y base de datos
| Fase | Corrección |
|---|---|
| **P** | `PassKey:Domain` = `investigacion.iqsec.com.mx` (desbloquea la passkey en Android e iOS) |
| **P** | Un solo proyecto Firebase entre el socket y las apps (hoy `demollaveesttal` vs `journey-comercial`) |
| **P** | `[Authorize]` en los endpoints (el JWT existe pero nadie lo exige) y la identidad desde el token, no del body |
| **P** | `ConfirmLink` valida que el teléfono sea de la cuenta del QR |
| **P** | Socket: rechazar si `AllowedOrigins` está vacío |
| **P** | Sacar `appsettings.json` del repo y rotar la contraseña expuesta |
| **P** | Desplegar `Recovery` en QA |
| **P** | ℹ️ Se quedan así: superusuario en Dev (anotado: usuario dedicado en QA/producción) y OTP por `mesa_configuracion`/Fielnet (Fielnet tarifica) |
| **MVP** | **Backend rediseñado multicliente**: `clientId` en todo el modelo; RP ID, orígenes, apps, `.well-known`, vigencias y prueba de vida por cliente |
| **MVP** | **Base propia** de Nok Nok con migraciones versionadas, usuario dedicado sin superusuario, usuario de solo lectura para `mesa_configuracion` |
| **MVP** | Esquema: correo único **por cliente**, `externalUserId`, passkey con `deviceid`/`rpid`/tipo, índice único en `credentialid`, limpieza de challenges y sesiones vencidas |
| **MVP** | Tokens sin JWT de sesión: token de enrolamiento (D10), firma de passkey en login y aprobaciones (D13), código de un solo uso canjeado por el backend del tercero (D4) |
| **MVP** | Login por QR real (F3): aprobación con firma de passkey del dueño; vigencia 3 min configurable hasta 30 s |
| **MVP** | Retirar la contraseña (`LoginWeb`, `LoginMobile`, `RecoverPassWord`, columnas `users.password*`) |
| **MVP** | Contrato OpenAPI `/v1`; errores sin detalles de PostgreSQL; fallas FIDO2 como 400; límites de peticiones por cliente |
| **MVP** | Secretos en bóveda (cadenas de conexión, llaves del QR, credenciales de Firebase); despliegue en contenedores; ambientes Dev / QA / Prod separados |
| **1.0** | Push de aprobación (F4) con canal del cliente o de Nok Nok; actualización del token push en el siguiente uso de la passkey (D14) |
| **1.0** | Gestión de dispositivos y passkeys (C3); recuperación (C2) en el backend nuevo |
| **1.0** | Certificación FIDO2 Server; prueba de penetración; observabilidad por cliente; CI/CD |
| **Después** | Llave física (F5) con atestación y MDS3; modo A (dominio del cliente) en autoservicio |

### 9.2 SDK Android (Kotlin, nativo)
| Fase | Corrección |
|---|---|
| **P** | App KMP como puente: sin funcionalidades nuevas; commit de `Feature/LoginQR`; probar el release con R8 |
| **MVP** | Contrato común del SDK (mismos nombres que iOS) antes de empezar |
| **MVP** | Librería Kotlin desde el código actual: `core`, `enrollment`, `passkey-login`, `qr-approval` (aprueba el login de la web), `liveness` opcional |
| **MVP** | Sin contraseña y sin sesión que guardar: `deviceId` en Keystore; al terminar, entrega el código de un solo uso a la app del tercero |
| **MVP** | Aprobación del QR con firma de passkey (Credential Manager) |
| **MVP** | Sacar del binario las credenciales de la prueba de vida |
| **MVP** | App de referencia nativa (Compose) sobre el SDK; publicación AAR en Maven privado |
| **1.0** | `push-approval` (F4): canal del cliente (`setPushToken` / `handlePush`) o app Firebase secundaria `noknok` |
| **1.0** | Atestación del dispositivo (Play Integrity); gestión de dispositivos (C3); recuperación (C2) |
| **Después** | `security-key` (F5, llave por NFC/USB) |

### 9.3 SDK iOS (Swift, nativo)
| Fase | Corrección |
|---|---|
| **P** | App KMP como puente; subir la llave APNs (.p8) a Firebase para que llegue el push |
| **MVP** | Contrato común del SDK (mismos nombres que Android) antes de empezar |
| **MVP** | Paquete Swift (SPM/XCFramework): `core`, `enrollment`, `passkey-login`, `qr-approval`, `liveness` opcional. Reutiliza `IOSEnlaceCrypto` (CryptoKit) y Firebase de `iOSSdkBridge.swift`; lector AVFoundation, red y flujo del QR reescritos en Swift con los vectores de prueba compartidos |
| **MVP** | Sin contraseña y sin sesión: `deviceId` en Keychain; código de un solo uso a la app del tercero |
| **MVP** | Aprobación del QR con firma de passkey (AuthenticationServices) |
| **MVP** | App de referencia nativa (SwiftUI) sobre el SDK |
| **1.0** | `push-approval` (F4): canal del cliente o de Nok Nok (en iOS el cliente entrega su llave APNs) |
| **1.0** | App Attest; gestión de dispositivos (C3); recuperación (C2) |
| **Después** | `security-key` (F5, llave por NFC/USB/Lightning) |

### 9.4 SDK web (TypeScript)
| Fase | Corrección |
|---|---|
| **P** | Fido2Bank como prototipo: subir a GitLab sin secretos (ya preparado); `docCaptureModelKey` fuera del bundle |
| **MVP** | Paquete npm + script, **sin depender de Angular**: `core`, `webauthn`, `qr-login` (con regeneración del QR al vencer), `liveness` opcional |
| **MVP** | Fin del `token = deviceId` en `localStorage`: la web recibe un código de un solo uso y el **backend del tercero** lo canjea y crea su sesión (en Fido2Bank lo hace su BFF con cookie `HttpOnly; Secure; SameSite`) |
| **MVP** | CORS cerrado a orígenes conocidos (hoy refleja cualquiera con credenciales); límite de tamaño solo en los endpoints de imágenes |
| **MVP** | Modo B: página alojada de Nok Nok y/o Related Origin Requests para webs de clientes |
| **1.0** | `push-login` (F4): espera con cuenta regresiva y alternativa a QR |
| **1.0** | Fido2Bank reconstruida como web de referencia sobre el SDK |
| **Después** | `security-key` (F5) en la UI; modo A |

### 9.5 Mesa de control
| Fase | Corrección |
|---|---|
| **P** | No existe: la configuración vive en `appsettings` y archivos de IIS; cambiar requiere publicar |
| **MVP** | Mínima: configuración por cliente en tablas (`client`, `client_origin`, `client_app`, `client_config`), cargada por **script revisado** con `audit_log`; sin consola |
| **1.0** | Consola privada (no expuesta a internet): SSO + llave FIDO2, roles, doble aprobación de cambios de seguridad, verificación de propiedad de dominio, auditoría inmutable, versionado y reversa (`mesa_de_control.md`) |
| **1.0** | Secretos por cliente en bóveda/HSM (credenciales Firebase del cliente, llaves APNs) |
| **Después** | Portal de autoservicio para clientes |

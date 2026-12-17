# Nok Nok · Definición de producto y estado del desarrollo

> **Versión 3.0 · 11/12/2026 (web primero).** Este es el documento de definición del producto: §1, §2, §5, §6 y §7 describen lo **vigente**. §3, §4, §5.3, §8 y §9 son el **diagnóstico del prototipo al 10/12/2026**: describen lo que existe hoy y qué corregir, y no se actualizan.
> Detalle por funcionalidad en [`hu/`](hu/README.md) · decisiones en [`decisiones.md`](decisiones.md) (DEC-01 a DEC-36) · diagramas en [`../diagramas/`](../diagramas/README.md) · pendientes y estado en **Asana**.
> Versión anterior (10/12, centrada en el celular), congelada: [`analisis_producto_2026-12-10.md`](analisis_producto_2026-12-10.md).

> ## ⚠️ LO QUE EXISTE HOY ES UN PROTOTIPO
> **La app móvil (KMP), la web Fido2Bank, el API (`NokNokQA`) y la base de datos actuales son un prototipo** que sirvió para validar el concepto: enrolamiento con passkey, login por QR con cifrado ECIES, socket y push.
> **No son el producto final.** Los hallazgos de este documento (seguridad, configuración global, contraseña, tokens, base compartida, etc.) **no son fallas a corregir de inmediato**: se resuelven **por fases** conforme se construyen los SDK nativos, el SDK web, el backend multicliente y la mesa de control.
> El prototipo solo recibe los arreglos mínimos para seguir probando en QA. Lo que hay que corregir, **agrupado por componente y fase**, está en la [**sección 9**](#9-correcciones-por-componente-y-fase).

> Fechas: 09/12/2026 (rama `NokNokQA` del API) · 10/12/2026 (base de datos; sección 8; decisiones 2 a 7: sin contraseña, prueba de vida opcional, push con canal del cliente o de Nok Nok, vigencia 3 min configurable hasta 30 s, backend rediseñado multicliente, SDK y apps móviles nativos; sección 9).
> Fuentes: épica EP-001 y HU-001 a HU-005 (v1.0, jul–ago 2025), los 3 repos (móvil, web, API), la BD `dbellave` (solo lectura), el API de QA (`investigacion.iqsec.com.mx:8013`) y las pruebas en equipo del 02/12/2026.

## 1. Qué es el producto

**Nok Nok permite que un cliente agregue passkeys y llaves físicas FIDO2 a su login sin rehacerlo.** El cliente conserva su login tradicional y sus usuarios. Nok Nok se encarga de crear, validar y administrar las credenciales FIDO2 y, en una segunda fase, de que el celular del usuario apruebe sus accesos a la web.

**Fase 1 · Web (DEC-18).** En el sitio del cliente, el usuario ya autenticado habilita una **passkey** o una **llave física** con una función del SDK web; después entra con cualquiera de las dos escribiendo su correo. El cliente sabe qué método se habilitó o se usó por un **resultado firmado** por Nok Nok.

**Fase 2 · Celular (DEC-23).** El celular se vincula como **aprobador** de los accesos a la web (push o QR). Se entrega de una de dos formas, según el cliente:
- **Cliente sin app:** la app **Nok Nok Authenticator**, una sola app en las tiendas para todos los clientes.
- **Cliente con app:** el **SDK móvil** dentro de su app; además, su app puede usar passkey o llave para entrar (cliente que solo quiere móvil).

| Pieza | Para quién | Entregable | Repo | Responsable |
|---|---|---|---|---|
| **SDK web** | Sitio del cliente | Paquete TS (npm) | `Web/sdk_fido2bank_web` | René |
| **Backend Nok Nok** | SDK y backend del cliente | API `/v1` multicliente + JWKS (+ socket y push en la fase 2) | `Web/nok-nok`, proyecto nuevo (DEC-31) | Eduardo |
| **Panel de control** | Operadores de IQSEC | Scripts (fase 1) y panel privado (después) | `Web/nok-nok` | Eduardo |
| **SDK Android** | App del cliente (fase 2) | AAR en Kotlin | `Android/sdk_fido2bank_android` | Alberto |
| **SDK iOS** | App del cliente (fase 2) | SPM en Swift | `IOS/sdk_fido2bank_ios` | Luis Vega |
| **App Nok Nok Authenticator** | Usuarios de clientes sin app (fase 2) | App Android e iOS en tiendas, sobre los SDK | `Android/app_authenticator_android` · `IOS/app_authenticator_ios` | Alberto · Luis Vega |
| **Clientes simulados A, B y C** | Demo y pruebas de punta a punta (no hay cliente real, DEC-33) | Backend demo + webs A/C + apps A/B ([`clientes_simulados.md`](clientes_simulados.md)) | `Web/app_clientes_demo_web`, `app_clientes_demo_android/ios` | René · Alberto · Luis |

**Clientes simulados (DEC-33).** Cada uno tiene su dominio, su backend (que firma el `userToken` y valida resultados) y sus apps, como lo tendría un cliente real:
| Cliente | Qué tiene | Usa | Prueba |
|---|---|---|---|
| **A · web + app** | Sitio web y app Android/iOS | SDK web + SDK móvil (`mobile_mode = SDK`) | Passkey o llave en web y en app; el celular con su app aprueba la web |
| **B · solo app** | App Android/iOS | SDK móvil | Passkey o llave dentro de la app (sin web) |
| **C · solo web** | Sitio web | SDK web + app Nok Nok Authenticator (`mobile_mode = AUTHENTICATOR`) | Passkey o llave en web; la app authenticator aprueba la web |

Repos, backend demo, dominios y alta en el panel: [`clientes_simulados.md`](clientes_simulados.md) (DEC-36).

**Sin certificación FIDO** en este alcance (DEC-32). **Prototipo congelado** (DEC-35).

## 2. Funcionalidades del producto

### Fase 1 · Web
| HU | Funcionalidad | Qué resuelve |
|---|---|---|
| [F1](hu/HU-F1-enrolamiento.md) | Habilitar passkey o llave física | El usuario ya autenticado crea su credencial; el cliente recibe "habilitado: passkey / llave" con su `id` |
| [C1](hu/HU-C1-login-passkey.md) | Inicio de sesión con passkey o llave | Correo + método → firma en el navegador → resultado firmado con `nonce` |
| [C3](hu/HU-C3-dispositivo.md) | Métodos del usuario | Listar y quitar passkeys, llaves (y el celular en la fase 2); baja del usuario. Es también la recuperación |
| [C4](hu/HU-C4-mesa-de-control.md) | Panel de control | Alta y configuración de clientes sin redesplegar; sin revisores (DEC-30) |

### Fase 2 · Celular
| HU | Funcionalidad | Qué resuelve |
|---|---|---|
| [M1](hu/HU-M1-vincular-dispositivo.md) | Vincular el celular aprobador | Con la app authenticator (QR desde el sitio) o con el SDK en la app del cliente (`userToken`) |
| [F3](hu/HU-F3-login-qr.md) / [F4](hu/HU-F4-autorizacion-push.md) | Entrar a la web aprobando con el celular | Push primero (con número de coincidencia) o QR; firma con la llave del dispositivo |
| [M2](hu/HU-M2-app-authenticator.md) | App Nok Nok Authenticator | La app para clientes sin app (ver §5.6) |
| F1 / C1 en móvil | Passkey o llave en la app del cliente | Las mismas funciones del SDK web, en Kotlin y Swift |

**Integradas o retiradas:** F5 llave física → integrada en F1/C1 · C2 recuperación → la cubren C3 + F1/M1 · F2 contraseña → retirada (DEC-02).

> **Las secciones 3 y 4 son el diagnóstico del prototipo al 10/12/2026** (usan la numeración de funcionalidades de entonces: F1 enrolamiento en el celular, F3 QR, F4 push, F5 llave física).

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

## 5. Cómo se construye

### 5.1 Dominio de las credenciales (RP ID)
- **Web: dominio del cliente (modo A, DEC-22).** El SDK corre en la página del cliente y el navegador crea la credencial para su dominio; el cliente no publica nada para la web.
- **App del cliente (fase 2):** el mismo dominio; el cliente publica `assetlinks.json` y `apple-app-site-association` en su dominio y registra sus apps en el panel. Así la misma passkey sirve en su web y en su app.
- **App Nok Nok Authenticator:** no usa passkeys; aprueba con la llave del dispositivo (DEC-24), así que no depende de dominios.
- El modo B (dominio de Nok Nok, DEC-01) no se necesita en el diseño actual; queda disponible si un cliente lo pide.

### 5.2 Arquitectura
Diagramas: [`00a` fase 1](../diagramas/00a_arquitectura_fase1_web.puml) · [`00b` fase 2](../diagramas/00b_arquitectura_fase2_celular.puml) · [`01` del prototipo al objetivo](../diagramas/01_prototipo_a_objetivo.puml).

**Confianza entre las piezas: tres firmas, sin WebSocket ni llamadas servidor a servidor en la fase 1 (DEC-21)**
| Sentido | Qué | Firma | Valida |
|---|---|---|---|
| Cliente → Nok Nok | `userToken` (correo, 5 min, un uso) | Backend del cliente con su llave privada (DEC-19) | Nok Nok con la llave pública registrada en el panel |
| Nok Nok → cliente | Resultado (`ENROLLED`, `LOGIN`, `REMOVED`, `DEVICE_LINKED`…) con `nonce` en el login | Nok Nok (ES256, JWKS público) (DEC-20) | Backend del cliente |
| Navegador / celular → Nok Nok | Firma WebAuthn (passkey o llave) · firma de la llave del dispositivo (fase 2) | El autenticador del usuario | Nok Nok |

**Funciones de los SDK** (mismos nombres en TypeScript, Kotlin y Swift)
| Función | SDK web | SDK móvil | Fase |
|---|---|---|---|
| `enroll(userToken, passkey \| security_key)` | ✅ | ✅ (app del cliente) | 1 / 2 |
| `login(email, passkey \| security_key, nonce)` | ✅ | ✅ (app del cliente) | 1 / 2 |
| `list` · `remove` · `deleteUser` (con `userToken`) | ✅ | ✅ | 1 (web) / 2 (móvil) |
| `linkDevice(userToken)` (QR para la app authenticator) | ✅ | — | 2 |
| `login(email, 'device', nonce)` (push o QR) | ✅ | — | 2 |
| `registerDevice(userToken)` · `linkFromQr` · `confirmLink` | — | ✅ | 2 |
| `accounts` · `scanLoginQr` · `handlePush` · `approve` · `reject` · `setPushToken` · `deviceStatus` · `unlinkDevice` | — | ✅ | 2 |

**Backend:** .NET 8 + Fido2NetLib + PostgreSQL, proyecto nuevo con rutas `/v1` dentro de `Web/nok-nok` (DEC-31). Reutiliza la lógica de passkey del prototipo y, en la fase 2, la firma del QR y el socket; sin ECIES (DEC-28, propuesta para Eduardo). El prototipo sigue hasta que Fido2Bank y la app usen los SDK.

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

### 5.4 Panel de control
Simple y sin revisores (DEC-30): red privada y entrada con llave FIDO2, validaciones automáticas en la base (formatos, dominio verificado por DNS TXT) e historial con reversa. Fase 1 con scripts versionados; el panel web después. Detalle en [HU-C4](hu/HU-C4-mesa-de-control.md).

### 5.5 Canal de push (fase 2)
| Forma de entrega | Canal | Qué entrega el cliente |
|---|---|---|
| App Nok Nok Authenticator | **Firebase / APNs de Nok Nok** | Nada |
| SDK en la app del cliente | **El del cliente** (DEC-04) | Su credencial de Firebase (a la bóveda) y su llave APNs |

En ambos casos la push solo lleva el `requestId`; el celular trae el detalle con una petición firmada.

### 5.6 App Nok Nok Authenticator (fase 2)
**Es el SDK móvil con una interfaz encima, para el cliente que no tiene app** (DEC-23, [HU-M2](hu/HU-M2-app-authenticator.md)). Se construye en paralelo con los SDK: lo que funciona en la app queda probado en el SDK.

| | SDK en la app del cliente | App Nok Nok Authenticator |
|---|---|---|
| Código | El SDK | El mismo SDK + pantallas + lista de cuentas |
| Vincular | `registerDevice(userToken)`, sin QR | QR que genera el sitio del cliente |
| Clientes | Uno (el dueño de la app) | Varios en la misma app |
| Push | Canal del cliente | Canal de Nok Nok |
| Passkey o llave para entrar a la app | Sí | No aplica: solo aprueba accesos a la web |
| Atestación de la llave del dispositivo | Opcional por cliente | Siempre (DEC-26) |

**Pantallas:** bienvenida y permisos · mis cuentas · agregar cuenta (lector) · iniciar sesión en la web (lector) · "¿Eres tú?" con número de coincidencia · detalle y quitar cuenta · historial local de 30 días · ajustes.

**Lo que necesita para salir a tiendas:**
1. Proyecto Firebase de Nok Nok y llave APNs de IQSEC (hoy no existen; el prototipo usa `journey-comercial`).
2. Cuentas de Google Play y Apple de IQSEC. El certificado *Distribution* de Apple vence el **18-dic-2026**; además, política de privacidad y ficha de cada tienda.
3. Android Key Attestation y App Attest configurados (atestación obligatoria, DEC-26).
4. Identidad visual: ícono, nombre "Nok Nok Authenticator" y logos de los clientes desde el panel.

## 6. Plan
El plan detallado (épicas E0, EC, E1–E7 e hitos H0–H5) está en [`plan_de_trabajo/`](plan_de_trabajo/README.md); el servidor y los recursos, en [`aprovisionamiento.md`](aprovisionamiento.md). **Las dos fases avanzan en paralelo** (DEC-34) contra el contrato del API; "fase" indica qué se entrega primero, no quién espera a quién. Orden general:

| Fase | Backend (Eduardo) | SDK web (René) | SDK móviles y app authenticator (Alberto · Luis) | Sale cuando… |
|---|---|---|---|---|
| **1 · Web** | Proyecto `/v1`, base nueva, `userToken`, resultado firmado y JWKS, F1/C1/C3, panel por scripts | `enroll`, `login`, `list`, `remove`; webs de los clientes A y C | **En paralelo (DEC-34)** con la fase 2 | Los clientes A y C habilitan y entran con passkey y con llave desde su sitio |
| **2 · Celular** | Dispositivos, solicitudes, socket, push, bóveda | `linkDevice`, `login(…'device')` | SDK Android/iOS, app Nok Nok Authenticator, apps de los clientes A y B | El cliente C aprueba con la app authenticator, el cliente A con su app y el cliente B entra a su app con passkey o llave |

## Equipo
Eduardo Hernández (backend, base de datos, panel de control) · René / Lisardo Rene Morgado (SDK web, Fido2Bank) · José Alberto Marín (SDK Android, app authenticator Android) · Luis Vega (SDK iOS, app authenticator iOS). Tareas en Asana "Producto NokNok - Certificación Fido 2".

## 7. Decisiones
La lista vigente está en [`decisiones.md`](decisiones.md). Las del 11/12 que definen esta versión:
- **DEC-18** web primero · **DEC-19** `userToken` firmado por el cliente · **DEC-20** resultado firmado con `nonce` · **DEC-22** dominio del cliente.
- **DEC-23** app authenticator (cliente sin app) o SDK (cliente con app) · **DEC-24** llave del dispositivo · **DEC-25** correo + `externalUserId` · **DEC-26** atestación · **DEC-27** biometría o PIN · **DEC-29** push primero con número de coincidencia · **DEC-30** panel sin revisores.
- **DEC-32** sin certificación · **DEC-33** clientes simulados A, B y C · **DEC-34** fases en paralelo · **DEC-35** prototipo congelado.
- **DEC-21** sin WS ni S2S en la fase 1 · **DEC-31** proyecto nuevo `/v1` en `Web/nok-nok` (aprobadas 11/12).
- **Propuesta para Eduardo:** DEC-28 (sin ECIES).

> **Las secciones 8 y 9 son el diagnóstico del prototipo al 10/12/2026** (dicen "mesa de control", "código canjeable", hitos H0–H5): sirven como lista de lo que existe y de la deuda a no heredar.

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

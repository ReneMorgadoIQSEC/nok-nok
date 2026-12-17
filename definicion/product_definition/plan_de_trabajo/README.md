# Plan de trabajo · metodología y hoja de ruta

> **v3.0 · 11/12/2026.** **Kanban por épicas con hitos** (DEC-13). Este archivo dice **cómo trabajamos y en qué orden**; **no lleva casillas**. Las tareas, responsables y estado viven en **Asana** (proyecto "Producto NokNok - Certificación Fido 2").
> Base: definición en [`../analisis_producto.md`](../analisis_producto.md) · HU en [`../hu/`](../hu/README.md) · clientes simulados en [`../clientes_simulados.md`](../clientes_simulados.md) · servidor y recursos en [`../aprovisionamiento.md`](../aprovisionamiento.md).
> Alcance: **fase 1 web y fase 2 celular en paralelo** (DEC-34) · **prototipo congelado** (DEC-35) · **sin certificación FIDO** (DEC-32) · probado con los **clientes simulados** A Fido2Bank, B FidoShop y C FidoSalud (DEC-33, DEC-36).

## Cómo trabajamos
- **Tablero** (secciones de Asana): Backlog → To Do (siguiente) → Working Progress → On Hold (**bloqueado**, con la dependencia anotada) → En revisión → Done.
- **Límite:** máximo 2 tareas por persona en Working Progress.
- **Cada tarea tiene:** responsable, épica, funcionalidad, tipo, hito y, si aplica, "depende de".
- **Revisión semanal (30 min, todo el equipo):** qué se cerró, qué está bloqueado, qué toma cada quien. Se actualiza Asana en la reunión.
- **Hecho =** código revisado por otra persona · pruebas en verde · desplegado en el servidor de QA · probado con el **cliente simulado** que corresponde · anotado en la bitácora.
- **Contrato primero:** nadie integra contra un endpoint que no está en el OpenAPI aprobado. Mientras el API no existe, los SDK y los clientes trabajan contra un **mock** generado del OpenAPI.
- **Decisiones nuevas** → [`../decisiones.md`](../decisiones.md). **Hallazgos** (seguridad, bugs) → tarea en Asana, no en documentos.

## Épicas
| Épica | Responsable | Repo(s) | Alcance |
|---|---|---|---|
| **E0 · Infraestructura** | Alberto | Servidor Linux, GitLab | Servidor, dominios y túnel, PostgreSQL, despliegue automático, registros de paquetes, cuentas externas ([`aprovisionamiento.md`](../aprovisionamiento.md)) |
| **EC · Contratos y calidad** | Todos | — | OpenAPI `/v1` (fase 1 y fase 2), interfaz común de los SDK, mock, matriz de pruebas de punta a punta, guía de integración para clientes |
| **E1 · Backend Nok Nok `/v1`** | Eduardo | `Web/nok-nok` (proyecto nuevo, DEC-31) | Base nueva, `userToken`, resultado firmado y JWKS, F1/C1/C3, dispositivos, solicitudes, socket y push |
| **E2 · Panel de control** | Eduardo | `Web/nok-nok` | Scripts de alta de clientes con validaciones y `audit_log` (fase 1); panel web después (DEC-30) |
| **E3 · SDK Android** | Alberto | `Android/sdk_fido2bank_android` | Passkey y llave en app, llave del dispositivo, vincular, aprobar |
| **E4 · SDK iOS** | Luis Vega | `IOS/sdk_fido2bank_ios` | Igual que E3 en Swift |
| **E5 · SDK web** | René | `Web/sdk_fido2bank_web` | `enroll`, `login`, `list`, `remove`, `deleteUser`, `linkDevice`, login con celular |
| **E6 · App Nok Nok Authenticator** | Alberto (Android) · Luis Vega (iOS) | `app_authenticator_android` · `app_authenticator_ios` | La app multicliente sobre los SDK (HU-M2) |
| **E7 · Clientes simulados** | René (backend demo, webs A y C) · Alberto (apps Android A y B) · Luis Vega (apps iOS A y B) | `Web/app_clientes_demo_web` · `app_clientes_demo_android` · `app_clientes_demo_ios` | Fido2Bank, FidoShop y FidoSalud integrando los SDK como clientes reales |

> Alberto concentra E0, E3, E6 y E7 Android. Si se suman desarrolladores, lo primero que conviene pasarles es **E6** o **E7**.

**Clasificación de cada tarea:**
- **Funcionalidad:** F1 · C1 · C3 · C4 · M1 · F3 · F4 · M2 · — (habilitadores sin funcionalidad).
- **Tipo:** `FUN` funcionalidad · `HAB` habilitador (esqueleto, contrato, librerías) · `SEG` seguridad · `INF` infraestructura.
- La **seguridad no es una épica**: es el tipo `SEG` dentro de la épica del componente; se ve con un filtro.

## Hoja de ruta (hitos)
| Hito | Sale cuando… | Funcionalidades |
|---|---|---|
| **H0 · Arranque** | Los 4 dominios responden por HTTPS con un despliegue automático; PostgreSQL con respaldo; repos creados; **contrato de la fase 1 aprobado** (OpenAPI + interfaz de los SDK) y su mock disponible; llaves compradas | — |
| **H1 · Passkey en la web** | En **Fido2Bank web** (A), un usuario con sesión habilita passkey **y** llave física, entra con las dos y el backend demo valida el resultado. **Contrato de la fase 2 aprobado** | F1 · C1 |
| **H2 · Fase 1 completa + passkey en apps** | A (web y app), **FidoShop** (B, app) y **FidoSalud** (C, web) habilitan, entran, listan y quitan passkeys y llaves; los tres clientes no se ven entre sí; altas por script del panel | F1 · C1 · C3 · C4 |
| **H3 · Vincular el celular** | FidoSalud vincula con la **app authenticator** por QR; Fido2Bank vincula su app sin QR; el celular aparece en la lista de métodos y se puede quitar | M1 · M2 |
| **H4 · Aprobar con el celular** | FidoSalud entra aprobando con la app authenticator (push con número de coincidencia y QR); Fido2Bank web entra aprobando con su app; rechazo y vencimiento funcionan | F3 · F4 |
| **H5 · Cierre y demo** | Matriz de pruebas completa en Android, iOS y navegadores; guía de integración; apps en prueba interna (Play y TestFlight); demo de los tres clientes | Todas |
| **Después** | Panel web, login sin correo, confirmación de operaciones, prueba de vida, publicación pública en tiendas | — |

```
H0 ─► H1 ─► H2 ───────────────► H5
        │                        ▲
        └► (contrato fase 2) ─► H3 ─► H4
   Fase 1 (web) y fase 2 (celular) avanzan en paralelo; la fase 2 usa el mock hasta que E1 entrega sus endpoints.
```

## Quién hace qué en cada hito (en paralelo)
| Hito | Eduardo (E1, E2) | René (E5, E7 web) | Alberto (E0, E3, E6, E7 Android) | Luis Vega (E4, E6, E7 iOS) |
|---|---|---|---|---|
| **H0** | Modelo de datos y OpenAPI de la fase 1; esqueleto de `NokNok.Api` | Interfaz del SDK web; esqueleto del backend demo con login tradicional | Servidor, dominios, túnel, base, runner, registros de paquetes; interfaz del SDK móvil | Interfaz del SDK iOS (mismos nombres que Android); esqueleto del paquete |
| **H1** | `register` / `login` (options y verify), `userToken`, resultado firmado, JWKS; scripts del panel; OpenAPI de la fase 2 | `enroll` y `login` en el SDK; backend demo (`user-token`, `nonce`, `result`) y web de Fido2Bank | SDK Android: `enroll` y `login` (passkey y llave NFC/USB) contra el mock; llave del dispositivo en Keystore | SDK iOS: lo mismo con AuthenticationServices; llave en Secure Enclave |
| **H2** | `credentials`, `deleteUser`, límites y errores; alta de A, B y C; registrar las apps de A y B en el panel | `list`, `remove`, `deleteUser`; web de FidoSalud; tres despliegues del backend demo; archivos de asociación en `demo-a` y `demo-b` | App de clientes Android (Fido2Bank y FidoShop) con passkey y llave; esqueleto de la authenticator (cuentas, ajustes) | Lo mismo en iOS |
| **H3** | `devices/link`, `devices`, atestación de la llave, socket | `linkDevice` en el SDK y "Agregar celular" en FidoSalud | SDK: `registerDevice`, `linkFromQr`, `confirmLink`; authenticator: agregar cuenta; Fido2Bank app: vincular | Lo mismo en iOS |
| **H4** | `login/device`, `auth/requests`, número de coincidencia, push por el canal de Nok Nok y del cliente | `login(email, 'device', nonce)` con push y QR | SDK: `handlePush`, `scanLoginQr`, `approve`; authenticator: "¿Eres tú?" e historial; Firebase | Lo mismo en iOS; APNs y App Attest |
| **H5** | Endurecer errores y límites; respaldo probado | Guía de integración web | Prueba interna en Google Play; guía de integración Android | TestFlight; guía de integración iOS |

## Reglas de orden
- **Contrato antes de código** (EC): la fase 1 se aprueba en H0 y la fase 2 en H1, para que el celular avance en paralelo.
- **Nada se integra contra QA** hasta que E0 cierre H0; antes se usa el mock.
- **Los clientes simulados consumen los SDK publicados** en los registros de GitLab, nunca el código fuente.
- **F3 y F4 dependen de M1:** sin celular vinculado no hay aprobación.
- **La certificación del Distribution de Apple** (vence el 18-dic-2026) se renueva antes de cualquier TestFlight.

## Asana
La propuesta anterior ([`asana_propuesta.md`](asana_propuesta.md), 10/12) quedó **desactualizada**: está armada sobre los hitos H0–H5 del modelo móvil. Se regenera con estas épicas y hitos y se publica **solo con aprobación de Alberto**.

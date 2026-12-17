# Guía para probar Nok Nok con la web y la app demo

> Para cualquiera del equipo. Cada acción deja su resultado **debajo de su sección** (verde si salió bien, rojo con el código `NN-…` si falló), en la web y en la app. Abajo de cada una queda además el registro completo.

## Antes de empezar
| Qué | Dónde |
|---|---|
| Web | `https://testf2b.marindevsolutions.com` · usuario cualquiera · contraseña: pedírsela a Alberto (`web_prueba/secrets/web_password`) |
| App | **Nok Nok Demo** (`./gradlew :app:installDebug` en `Android/sdk_fido2bank_android`) |
| Cliente | QA-POSTMAN (`b1d940cb-…`), `rpId` = `testf2b.marindevsolutions.com` |
| Correo | El mismo en la web y en la app (por omisión `movil.prueba@example.com`) |

En la app: "Web de prueba" = `https://testf2b.marindevsolutions.com`, "Clave de la web" = la contraseña → **Inicializar**.
La web solo responde si la Mac de Alberto, el túnel y la web están arriba (`web_prueba/README.md`).

## Fase 1 · passkey o llave física
| Funcionalidad | Dónde | Pasos | Resultado esperado |
|---|---|---|---|
| Habilitar passkey en el celular | App · Passkey | "Habilitar passkey" → hoja del sistema → huella | `OK · habilitado`; en la web, **Listar** muestra `PASSKEY · <gestor>` |
| Entrar con passkey en el celular | App · Passkey | "Entrar con passkey" → huella | `OK · sesión iniciada · nonce …` |
| Passkey duplicada | App · Passkey | "Habilitar passkey" otra vez | `NN-DUPLICATE` (el gestor avisa que ya existe) |
| Llave física | App · Passkey | "Habilitar llave" → acercar la llave (NFC) o conectarla (USB-C) | `OK`; si se elige el gestor del celular: `NN-METHOD` |
| Habilitar en el navegador | Web · Passkey | Método "Passkey" → "Habilitar" → Touch ID / teléfono / llave | Recuadro verde `OK · resultado válido (ENROLLED)` |
| Entrar en el navegador | Web · Passkey | "Iniciar sesión" | `OK · resultado válido (LOGIN)` |
| Listar / quitar | Web o App · Métodos | "Listar", luego "Quitar" en uno | Lista; `REMOVED` |
| Baja del usuario | Web o App | "Baja del usuario" | `USER_DELETED`; quita métodos y celular |

## Fase 2 · el celular aprueba
| Funcionalidad | Dónde | Pasos | Resultado esperado |
|---|---|---|---|
| Vincular el celular | App · Vincular | "Modo B: vincular" → huella | `OK · vinculado`; en la web, **Listar** muestra `DEVICE · <modelo>` |
| Aprobar por QR | Web · Celular (canal QR) + App · Pantallas del SDK | Web: "Pedir aprobación" → App: "Escanear QR" → huella → "Sí, soy yo" → huella | Web: `SCANNED` y luego verde `APPROVED · resultado válido · nonce coincide` |
| Rechazar por QR | Igual | … → "No fui yo" → huella | Web: rojo `REJECTED` |
| QR ya usado | App · Aprobar (texto del QR) | Usar el mismo QR otra vez | `NN-USED` |
| Aprobar por push | Web · Celular (canal PUSH) + App | Web: "Pedir aprobación" muestra el número → llega la notificación al celular → tocarla → huella → tocar **el número de la web** → huella | Web: verde `APPROVED`. Si la push no llega, usar "¿Eres tú? de la push" con el `requestId` |
| Número equivocado | Igual | Tocar otro número | Web: rojo `REJECTED` |
| Estado del celular | App · Cuentas | "Estado" → huella | `ACTIVE` (o `REVOKED` si lo quitaron desde la web) |
| Token de push | App · Cuentas | "Enviar push token" → huella | `OK · token enviado` |
| Desvincular | App · Cuentas | "Desvincular" → huella | Desaparece la cuenta; en la web ya no sale `DEVICE` |
| Revocado desde la web | Vincular → Web: "Baja del usuario" → App: "Estado" | | `REVOKED` y la cuenta desaparece del celular (el servidor responde `NN-DEVICE-UNKNOWN`) |

## Notas
- Aprobar pide **dos huellas** (traer el "¿Eres tú?" y aprobar): es la nota T1 pendiente con Eduardo.
- Las push llegan por Firebase journey-comercial (configurado en QA el 15/12/2026). La app debe estar vinculada con su token (se manda al vincular o con "Enviar push token").
- El "¿Eres tú?" muestra "Navegador en Otro" porque la web de prueba llama al API desde su servidor; con el SDK web saldrá el navegador real.
- Los resultados de cada sesión de pruebas van en un archivo por fecha en esta carpeta.

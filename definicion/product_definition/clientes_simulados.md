# Clientes simulados A, B y C

> 11/12/2026 · **Aprobado** (DEC-36) para cumplir DEC-33: no hay cliente real, así que tres clientes simulados prueban el producto de punta a punta y sirven de demo. Detalle funcional en [`hu/`](hu/README.md); decisiones en [`decisiones.md`](decisiones.md).

## Regla principal
Cada cliente simulado se integra **como lo haría un cliente real**:
- Consume los SDK **como paquete publicado** (npm, AAR, SPM), no como código fuente. Así se prueba también la distribución.
- Tiene **su propio dominio**, **su propio backend** con **su propia llave** para firmar el `userToken`, y **su propio login tradicional**.
- Está dado de alta en el **panel de control** como cualquier cliente (script de la fase 1).

## Los tres clientes
| Cliente | Marca (propuesta) | Qué tiene | `mobile_mode` | Qué prueba |
|---|---|---|---|---|
| **A · web + app** | **Fido2Bank** (banco) | Sitio web + app Android/iOS | `SDK` | F1/C1/C3 en web y en app · la misma passkey en web y app · M1 directo con `registerDevice` · F3/F4 aprobando con su app |
| **B · solo app** | **FidoShop** (tienda) | App Android/iOS (sin web) | ninguno | F1/C1/C3 dentro de la app (passkey y llave NFC/USB) |
| **C · solo web** | **FidoSalud** (salud) | Sitio web (sin app) | `AUTHENTICATOR` | F1/C1/C3 en web · M1 por QR con la app Nok Nok Authenticator · F3/F4 aprobando con ella |

## Repos (aprobados; los crea Alberto en GitLab)
Convención de nombres de los repos nuevos: `<tipo>_<nombre>_<plataforma>`, igual que `sdk_fido2bank_android` y `app_authenticator_android`.

| Pieza | Repo | Responsable | Contenido |
|---|---|---|---|
| **Backend demo + webs A y C** | `Web/app_clientes_demo_web` | René | Monorepo NestJS + Angular: `apps/backend` (un solo código para A, B y C) · `apps/web-a` · `apps/web-c` |
| **SDK web** | `Web/sdk_fido2bank_web` | René | Paquete npm que consumen `web-a` y `web-c` |
| **Apps A y B · Android** | `Android/app_clientes_demo_android` | Alberto | Una app con dos *flavors* (`clienteA`, `clienteB`): distinto `applicationId`, nombre, colores y dominio |
| **Apps A y B · iOS** | `IOS/app_clientes_demo_ios` | Luis Vega | Una app con dos *targets* (A y B) |
| **App Nok Nok Authenticator** | `Android/app_authenticator_android` · `IOS/app_authenticator_ios` (ya existen) | Alberto · Luis Vega | La usa el cliente C |
| **SDK móviles** | `Android/sdk_fido2bank_android` · `IOS/sdk_fido2bank_ios` (ya existen) | Alberto · Luis Vega | Los consumen las apps de clientes y la authenticator |

Con *flavors* y *targets*, cada plataforma mantiene **una sola app de clientes** en lugar de dos, y cada variante se instala como una app distinta.

## Backend demo (un código, tres despliegues)
Se despliega **una vez por cliente**, cada despliegue con su configuración (`clientId`, llave privada y `kid`, dominio, apps):

| Endpoint del backend demo | Para qué | A | B | C |
|---|---|---|---|---|
| `POST /login` (correo + contraseña de prueba) | Su **login tradicional** (lo que Nok Nok no reemplaza) | ✅ | ✅ | ✅ |
| `POST /noknok/user-token` | Firma el `userToken` del usuario con sesión (DEC-19) | ✅ | ✅ | ✅ |
| `GET /noknok/nonce` | Genera y guarda el `nonce` del login (DEC-20) | ✅ | ✅ | ✅ |
| `POST /noknok/result` | Valida el resultado firmado con el JWKS de Nok Nok y crea la sesión o guarda el método | ✅ | ✅ | ✅ |
| `/.well-known/assetlinks.json` · `apple-app-site-association` | Asocia sus apps con su dominio (passkeys en app) | ✅ | ✅ | — |
| Sitio web (Angular) | Pantallas de login, "Seguridad" (métodos) y "Agregar celular" | ✅ | — | ✅ |

## Dominios (subdominios de `marindevsolutions.com`; los configura Alberto)
| Cliente | Dominio | Qué sirve |
|---|---|---|
| A | `fido2bank.marindevsolutions.com` | Web A + su backend + `assetlinks.json` / `apple-app-site-association` |
| B | `fidoshop.marindevsolutions.com` | Solo su backend (API para su app) + archivos de asociación |
| C | `fidosalud.marindevsolutions.com` | Web C + su backend |

**Regla:** el `rpId` de cada cliente es **su subdominio**, nunca `marindevsolutions.com`. Si se usara el dominio padre, las passkeys de un cliente servirían en los otros y dejarían de ser clientes separados. HTTPS obligatorio en los tres.

## Diseño de las webs y apps
Sin Figma: usan el **diseño y los colores del prototipo Fido2Bank**. Tokens (de `apps/web/src/styles` del prototipo):
| Token | Valor |
|---|---|
| Tipografía | Poppins |
| Azul principal (`--blue-50`) | `#017BE0` · fondo suave `#017BE01A` |
| Azul oscuro (`--blue-100`) | `#2C235C` |
| Grises | `#D9D9D9` · `#B3B3B3` · `#8A8A8A` |
| Éxito / error | `#0F6E00` · `#BB0003` |
| Radios | 4 · 8 · 12 · 16 · 20 · 24 px |

Para distinguir a los clientes, B y C cambian solo el color principal y el logo; la estructura es la misma.

## Alta en el panel de control
Por script, uno por cliente: `clientId`, llave pública (`kid`), `rpId` = su dominio, orígenes, métodos (passkey y llave), apps Android/iOS (A y B), `mobile_mode` (A `SDK`, B ninguno, C `AUTHENTICATOR`) y, en la fase 2, canal de push (A su Firebase; C el de Nok Nok). `mobile_mode` solo decide cómo se vincula el celular aprobador de la web; las passkeys y llaves dentro de la app (cliente B) no dependen de él.

## Usuarios de prueba
Cada backend demo trae usuarios fijos (correo + contraseña de prueba) para su login tradicional; con ellos se habilitan passkeys, llaves y celular. Llaves físicas para probar: ver [`llaves_fido2_compra.md`](llaves_fido2_compra.md).

## Preguntas cerradas (11/12/2026)
- Marcas: A Fido2Bank, B FidoShop, C FidoSalud.
- Repos: aprobados con los nombres de arriba; los crea Alberto.
- Dominios: subdominios de `marindevsolutions.com`.
- Diseño: sin Figma, con el diseño y los colores del prototipo.
- Llaves físicas: no hay; propuesta de compra en [`llaves_fido2_compra.md`](llaves_fido2_compra.md).

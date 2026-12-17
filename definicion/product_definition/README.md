# Nok Nok · Product definition

> ## ⚠️ LO QUE EXISTE HOY ES UN PROTOTIPO
> La app móvil (KMP), la web Fido2Bank, el API `NokNokQA` y la base actuales **son un prototipo**. Sus hallazgos se corrigen **por fases** al construir el backend multicliente, el panel de control y los SDK (Android, iOS, web).

**Nok Nok** es un SDK (Android, iOS y web) para que un tercero agregue autenticación FIDO2/WebAuthn **sin rehacer su login**: el tercero conserva sus usuarios; Nok Nok se encarga de passkeys y llaves físicas en la web (fase 1) y de la aprobación desde el celular con QR y push (fase 2).

## Cómo está organizado (una función por lugar)
| Qué | Dónde | Regla |
|---|---|---|
| **Qué es el producto** | Este README | Visión, funcionalidades, equipo |
| **Clientes simulados A, B y C** | [`clientes_simulados.md`](clientes_simulados.md) | Repos, backend demo, dominios y diseño · compra de llaves en [`llaves_fido2_compra.md`](llaves_fido2_compra.md) |
| **Servidor, dominios y recursos** | [`aprovisionamiento.md`](aprovisionamiento.md) | Servidor Linux de la intranet, Cloudflare Tunnel, PostgreSQL, secretos, despliegue, cuentas externas |
| **Cómo se programa** | [`../development/`](../development/README.md) | Resumen del API y guía móvil (arquitectura, flujos, pantallas) |
| **Qué se decidió** | [`decisiones.md`](decisiones.md) | Única lista de decisiones (DEC-xx) |
| **Qué debe hacer cada funcionalidad** | [`hu/`](hu/README.md) | Criterios de aceptación por funcionalidad |
| **Cómo se construye** | [`../diagramas/`](../diagramas/README.md) (arquitectura objetivo y un diagrama por HU), [`analisis_producto.md`](analisis_producto.md) §5, [`mvp_multicliente.md`](mvp_multicliente.md) (requisitos del backend), [`mesa_de_control.md`](mesa_de_control.md) | Diseño técnico |
| **En qué orden** | [`plan_de_trabajo/`](plan_de_trabajo/README.md) | Metodología, épicas, hitos y su criterio de salida. **Sin casillas** |
| **Qué falta y cómo va** | **Asana** · proyecto "Producto NokNok - Certificación Fido 2" | **Única fuente** de pendientes y estado |
| **Qué pasó** | `Agentes_IQSEC/Bitacora/` | Registro diario |

> `analisis_producto.md` es la **definición vigente del producto** (v3.0, 11/12/2026: §1, §2, §5, §6, §7) más el **diagnóstico del prototipo** al 10/12 (§3, §4, §5.3, §8, §9, que no se actualizan). La versión del 10/12 quedó congelada en `analisis_producto_2026-12-10.md`.

## Funcionalidades
**Fase 1 · Web primero (DEC-18):** el usuario, ya autenticado en el sitio del cliente, habilita passkey o llave física y después entra con cualquiera pasando su correo.

| # | Funcionalidad | Notas |
|---|---|---|
| F1 | Habilitar passkey o llave física (enrolamiento web) | `userToken` firmado por el cliente (DEC-19); resultado firmado (DEC-20) |
| C1 | Inicio de sesión con passkey o llave física | Correo + método; resultado firmado con `nonce` |
| C3 | Métodos del usuario | Listar y quitar con `userToken` |
| C4 | Panel de control | Eduardo; llave pública del cliente, `rpId` = su dominio (DEC-22) |

**Fase 2 · Celular (DEC-23):** app **Nok Nok Authenticator** multicliente y **SDK móvil** en la app del cliente, en paralelo. M1 vincular el celular aprobador (QR o `userToken`) · F3 / F4 entrar a la web aprobando con el celular (QR o push, llave del dispositivo DEC-24) · M2 app authenticator · F1/C1 también en la app del cliente (cliente B). F5 (llave física) quedó integrada en F1/C1. C2 recuperación retirada (la cubren C3 + F1/M1). ~~F2 contraseña~~ retirada (DEC-02).

**Alcance (11/12):** sin certificación FIDO (DEC-32) · tres clientes simulados A (web + app), B (solo app) y C (solo web) (DEC-33) · fases en paralelo (DEC-34) · prototipo congelado (DEC-35).

## Equipo
Eduardo Hernández (API, base de datos, panel de control) · Alberto Marín (SDK Android) · Luis Vega (SDK iOS) · René Morgado (SDK web).

## Otros archivos
- [`revision_alineacion_2026-12-14.md`](revision_alineacion_2026-12-14.md): revisión de alineación antes de codificar (bloqueantes, inviabilidades de la fase 2, correcciones y condiciones para empezar).
- [`mensaje_eduardo_hallazgos.md`](mensaje_eduardo_hallazgos.md): mensaje con hallazgos del API/BD (para enviar).
- Contexto por repo: `../nok-nok-api/` (API y base de datos), `../fido2bank/` (web), `../loginQR/` (prototipo del QR y diagnóstico FIDO2).
- Repos (en `~/Documents/GitHub`, índice en `Agentes_IQSEC/Proyects_route.txt`):
  | Pieza | Repo | Responsable | Estado |
  |---|---|---|---|
  | SDK Android | `Android/sdk_fido2bank_android` | Alberto | Nuevo 11/12, solo README (`main`) |
  | App Authenticator Android | `Android/app_authenticator_android` | Alberto | Nuevo 11/12, solo README (`main`) |
  | SDK iOS | `IOS/sdk_fido2bank_ios` | Luis Vega | Nuevo 11/12, solo README (`main`) |
  | App Authenticator iOS | `IOS/app_authenticator_ios` | Luis Vega | Nuevo 11/12, solo README (`main`) |
  | SDK web | `Web/sdk_fido2bank_web` | René | Nuevo (DEC-36) |
  | Clientes demo: backend + webs A y C | `Web/app_clientes_demo_web` | René | Nuevo (DEC-36) |
  | Clientes demo: apps A y B | `Android/app_clientes_demo_android` · `IOS/app_clientes_demo_ios` | Alberto · Luis Vega | Nuevos (DEC-36) |
  | Fido2Bank actual (prototipo, congelado DEC-35) | `Web/fido2bank/Fido2Bank` | René | NestJS + Angular (`main`) |
  | API actual (prototipo/puente) | `Web/nok-nok` | Eduardo | Rama `NokNokQA` |
  | App KMP (prototipo/puente) | `multiplatform/proyecto_nok_nok/nok_nok` | — | `Feature/LoginQR`, sin features nuevas (DEC-07) |

  Los cuatro repos nuevos están en GitLab `172.21.151.12` (`alberto-marin/android/…`, `alberto-marin/ios/…`). El backend multicliente nuevo todavía no tiene repo.
- HU v1.0 (2025): `~/Documents/GitHub/multiplatform/proyecto_nok_nok/nok_nok/Requerimeintos/` · Figma: https://www.figma.com/design/flE1Rz4AUPPHJyQxFYQCiY/NOK--NOK

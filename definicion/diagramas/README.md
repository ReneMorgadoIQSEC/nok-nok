# Diagramas · Nok Nok

> 11/12/2026 (v3.0, web primero) · Arquitectura objetivo y cómo cumple cada HU. Fuente de verdad del detalle: `../product_definition/hu/` y `../product_definition/decisiones.md`.
> Los diagramas del **prototipo** (enlace de dispositivo, nov–dic 2026) están en [`prototipo/`](prototipo/README.md) como historial.

**Colores:** 🟩 verde = se reutiliza del prototipo · 🟦 azul = nuevo, hay que construirlo · ⬜ gris = del cliente o externo.

## Arquitectura
| Archivo | Qué muestra |
|---|---|
| [`00a_arquitectura_fase1_web.puml`](00a_arquitectura_fase1_web.puml) | **Arquitectura de la fase 1 (web)**: sitio con SDK web, backend del cliente (firma el `userToken`, pone el `nonce`, valida con el JWKS), navegador, API `/v1`, JWKS, base y panel de control. Nota con las tres firmas |
| [`00b_arquitectura_fase2_celular.puml`](00b_arquitectura_fase2_celular.puml) | **Arquitectura de la fase 2 (celular)**: app del cliente con SDK móvil o app Nok Nok Authenticator según `mobile_mode`, peticiones firmadas por la llave del dispositivo, socket, push (Firebase/APNs) y bóveda |
| [`01_prototipo_a_objetivo.puml`](01_prototipo_a_objetivo.puml) | **Qué hay que hacer**: de cada pieza del prototipo, a qué pieza de la fase 1 o la fase 2 pasa (con los repos nuevos) y qué se retira |

## Cómo se cumple cada HU
| Archivo | HU | Fase | Puntos clave |
|---|---|---|---|
| [`10_hu_f1_enrolamiento.puml`](10_hu_f1_enrolamiento.puml) | F1 | 1 | `userToken` del cliente → options → `create` (passkey o llave) → verify → resultado firmado que valida el backend del cliente |
| [`11_hu_c1_login_passkey.puml`](11_hu_c1_login_passkey.puml) | C1 | 1 | `nonce` del cliente → options (sin revelar si el correo existe) → `get` → verify → resultado firmado con `nonce` |
| [`12_hu_c3_metodos.puml`](12_hu_c3_metodos.puml) | C3 | 1 | Listar y quitar con `userToken`; *Signal API*; baja del usuario; la recuperación es quitar y volver a habilitar |
| [`13_hu_m1_vincular_celular.puml`](13_hu_m1_vincular_celular.puml) | M1 | 2 | `mobile_mode`: QR con la app authenticator o directo con el SDK; llave del dispositivo, atestación, reemplaza al anterior |
| [`14_hu_f3_f4_aprobar_celular.puml`](14_hu_f3_f4_aprobar_celular.puml) | F3 + F4 | 2 | Push primero con número de coincidencia o QR; aprobación firmada por la llave del dispositivo; mismo resultado firmado |
| [`15_hu_c4_panel_de_control.puml`](15_hu_c4_panel_de_control.puml) | C4 | 1 / después | Script o panel → checks de la base → `audit_log` → `pg_notify`; verificación DNS; sin revisores |

HU-M2 (app authenticator) no tiene diagrama propio: su flujo está en `13` y `14`.

## Estilo común
[`_estilo.iuml`](_estilo.iuml) (colores `C_NUEVO`, `C_REUSA`, `C_TERCERO` y tipografía); cada diagrama lo incluye.

## Cómo verlos
- VS Code: extensión *PlantUML* (jebbs.plantuml), `Alt+D`. Los diagramas de componentes usan `!pragma layout smetana`, así que **no requieren Graphviz**.
- En línea: https://www.plantuml.com/plantuml (pegar el contenido de `_estilo.iuml` en lugar del `!include`).
- Exportar: `java -jar plantuml.jar -tpng -o png *.puml`.

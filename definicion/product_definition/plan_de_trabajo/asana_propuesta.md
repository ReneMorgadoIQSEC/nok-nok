# Propuesta de estructura en Asana · para revisión

> ⚫ **DESACTUALIZADA (11/12/2026).** Armada sobre el plan anterior (modelo móvil, épica E0 de prototipo, certificación). El plan vigente es [`README.md`](README.md) v3.0; esta propuesta se regenera con sus épicas (E0 infraestructura, EC, E1–E7) y sus hitos antes de tocar Asana.

> 10/12/2026 · **Nada de esto está creado en Asana.** Se publica solo con aprobación de Alberto (y del dueño del proyecto). Después de cargarlo, este archivo queda como historial y **Asana es la única fuente**.

## 1. Proyecto
**Producto NokNok - Certificación Fido 2** (gid `1210561459891099`, vista tablero).
- Dueño: **Jesús Eduardo Méndez Méndez**. El proyecto tiene 18 miembros, así que conviene **avisarle antes de cambiar secciones o campos**.
- **Luis Vega (Jose Luis Vega Yañez) no es miembro del proyecto**: hay que agregarlo.
- Hoy: 22 tareas (18 cerradas, 4 abiertas); un campo personalizado, "Avance real (%)".

## 2. Secciones (tablero)
Se reutilizan las actuales; solo se agrega una.

| Actual | Uso en Kanban | Cambio |
|---|---|---|
| Backlog | Todo lo identificado, sin orden aún | — |
| To Do | **Siguiente**: lo priorizado para tomar | — |
| Working Progress | **En curso** (máx. 2 por persona) | — |
| On Hold | **Bloqueado** (anotar de qué depende en la descripción) | — |
| — | **En revisión** (code review / prueba en QA) | **Agregar** antes de Done |
| Done | Hecho (cumple la definición de hecho) | — |

## 3. Campos personalizados (agregar al proyecto)
| Campo | Tipo | Opciones |
|---|---|---|
| Épica | Selección | E0 Prototipo · EC Contratos y calidad · E1 Backend multicliente · E2 Mesa de control · E3 SDK Android · E4 SDK iOS · E5 SDK web |
| Funcionalidad | Selección múltiple | F1 · C1 · F3 · F4 · F5 · C2 · C3 · C4 |
| Tipo | Selección | FUN · HAB · SEG · PRO |
| Hito | Selección | H0 · H1 · H2 · H3 MVP · H4 1.0 · H5 |
| Orden | Número | Posición en la hoja de ruta (para ordenar la vista de lista) |

Crear campos requiere permisos en el workspace. **Plan B** si no se pueden crear: prefijo en el nombre (`[E1·F3·SEG] …`) y etiquetas.

**Hitos** como tareas tipo *milestone*: H0 · Prototipo estable, H1 · Contratos, H2 · Núcleo, H3 · MVP, H4 · 1.0.

**Vistas guardadas sugeridas:** por épica (agrupar por Épica) · seguridad (filtro Tipo = SEG) · por funcionalidad (filtro Funcionalidad) · mis tareas (filtro responsable).

## 4. Tareas abiertas que ya existen
| Tarea actual | Responsable | Propuesta |
|---|---|---|
| Pruebas integrales del enlace de dispositivo con app y web | Eduardo | Se queda; corresponde a **0.6** (E0, H0) |
| Servicio de recuperación de cuenta por OTP para HU005 | Eduardo | Se queda; corresponde a **0.8b** (desplegar en QA) |
| Aplicacion Multiplataforma Nok Nok (6 subtareas) | Alberto | Revisar subtareas; las vigentes pasan a E0 y la tarea se cierra al terminar H0 |
| Flujo de Inicio de sesion desde Web | sin responsable | Preguntar a René si es el login por QR; si sí, pasa a **3.4** (E5) |

## 5. Tareas nuevas
"Orden" indica la secuencia; ∥ = en paralelo con la anterior. Una tarea por responsable: lo que antes era "Alberto + Luis" se separa en dos tareas.

### H0 · Prototipo estable (E0)
| Orden | Tarea | Resp. | Func. | Tipo | Depende de |
|---|---|---|---|---|---|
| 0.1 | `PassKey:Domain = investigacion.iqsec.com.mx` y verificar con `diagnostico_fido2.py` | Eduardo | F1, C1 | PRO | — |
| 0.2 ∥ | Unificar el proyecto Firebase del socket con el de las apps | Eduardo | F4 | PRO | — |
| 0.3 ∥ | Subir la llave APNs (.p8) a Firebase | Luis | F4 | PRO | — |
| 0.4 ∥ | Commit de `Feature/LoginQR`, limpiar `google-services.json` de iOS, probar release con R8 | Alberto | F1, F3 | PRO | — |
| 0.5 ∥ | Fido2Bank a GitLab; `docCaptureModelKey` fuera del bundle; CORS cerrado | René | — | SEG | — |
| 0.6a | Probar passkey y QR en Android contra QA | Alberto | F1, F3 | PRO | 0.1, 0.2 |
| 0.6b ∥ | Probar passkey y QR en iOS contra QA | Luis | F1, F3 | PRO | 0.1, 0.2, 0.3 |
| 0.7 | `[Authorize]` en endpoints; `ConfirmLink` valida dueño; socket rechaza `AllowedOrigins` vacío | Eduardo | F3 | SEG | — |
| 0.8a ∥ | `appsettings.json` fuera del repo y rotar la contraseña expuesta | Eduardo | — | SEG | — |
| 0.8b ∥ | Desplegar `Recovery` en QA | Eduardo | C2 | PRO | — |

### H1 · Contratos
| Orden | Tarea | Épica | Resp. | Func. | Tipo | Depende de |
|---|---|---|---|---|---|---|
| 1.1 | Stack y despliegue del backend nuevo (.NET 8 + Fido2NetLib, contenedores) | E1 | Eduardo | — | HAB | — |
| 1.2 | Modelo de datos multicliente (`clientId` en todo; `mvp_multicliente.md` §2–4) | E1 | Eduardo | — | HAB | 1.1 |
| 1.3 ∥ | Esquema de configuración por cliente (modo, RP ID, orígenes, apps, `liveness`, `push_channel`, `qr_ttl`, `push_ttl`) | E2 | Eduardo | C4 | HAB | 1.1 |
| 1.4 | Modelo de tokens: enrolamiento, firma de passkey, código de un solo uso y canje | EC | Eduardo | F1, C1, F3 | SEG | — |
| 1.5 | OpenAPI `/v1` | EC | Eduardo | F1, C1, F3 | HAB | 1.2, 1.4 |
| 1.6 | Contrato del SDK (mismos nombres en Kotlin, Swift, TS) | EC | Alberto | F1, C1, F3 | HAB | 1.5 |
| 1.7 ∥ | Vectores de prueba compartidos (JSON) + generador Python | EC | Alberto | F3 | HAB | — |
| 1.8 ∥ | Mock del API desde el OpenAPI | EC | Eduardo | — | HAB | 1.5 |

### H2 · Núcleo
| Orden | Tarea | Épica | Resp. | Func. | Tipo | Depende de |
|---|---|---|---|---|---|---|
| 2.1 | Base propia con migraciones; usuario dedicado; lectura de `mesa_configuracion` | E1 | Eduardo | — | HAB | 1.2 |
| 2.2 | Tablas de cliente + resolución del cliente (header + origen firmado) | E1 | Eduardo | — | HAB | 2.1 |
| 2.3 | Mesa de control mínima: scripts revisados, validaciones, `audit_log`, `pg_notify` | E2 | Eduardo | C4 | HAB | 2.2 |
| 2.4 ∥ | SDK Android: librería, portar `domain`/`data` de KMP, `core` | E3 | Alberto | — | HAB | 1.6, 1.8 |
| 2.5 ∥ | SDK iOS: Swift Package, `Core` | E4 | Luis | — | HAB | 1.6, 1.8 |
| 2.6 ∥ | SDK web: paquete npm sin Angular, `core` | E5 | René | — | HAB | 1.6, 1.8 |
| 2.7 | Identidades por cliente + token de enrolamiento | E1 | Eduardo | F1 | FUN | 2.2 |
| 2.8 | Registro de passkey por cliente (RP ID/orígenes; `deviceid`, `rpid`, tipo; índice único) | E1 | Eduardo | F1 | FUN | 2.7 |
| 2.9 | Login con passkey → código de un solo uso + canje | E1 | Eduardo | C1 | FUN | 2.8 |
| 2.10 ∥ | `.well-known` dinámicos | E1 | Eduardo | F1 | HAB | 2.2 |
| 2.11 ∥ | Errores sin detalles internos, FIDO2 → 400, límites por cliente, secretos en bóveda | E1 | Eduardo | — | SEG | 2.2 |
| 2.12a | `enrollment` + `liveness` Android | E3 | Alberto | F1 | FUN | 2.4, 2.8 |
| 2.12b ∥ | `Enrollment` + `Liveness` iOS | E4 | Luis | F1 | FUN | 2.5, 2.8 |
| 2.12c ∥ | `enroll()` + `liveness` web | E5 | René | F1 | FUN | 2.6, 2.8 |
| 2.13a | `passkey-login` Android | E3 | Alberto | C1 | FUN | 2.12a, 2.9 |
| 2.13b ∥ | `PasskeyLogin` iOS | E4 | Luis | C1 | FUN | 2.12b, 2.9 |
| 2.13c ∥ | `loginWithPasskey()` web | E5 | René | C1 | FUN | 2.12c, 2.9 |
| 2.14 | Alta de 2 clientes de prueba y prueba de aislamiento | E1 | Eduardo | — | SEG | 2.13a–c |

### H3 · MVP
| Orden | Tarea | Épica | Resp. | Func. | Tipo | Depende de |
|---|---|---|---|---|---|---|
| 3.1 | Login QR multicliente (QR firmado con `clientId`, `qr_ttl`, socket) | E1 | Eduardo | F3 | FUN | 2.14 |
| 3.2 | Aprobación con firma de passkey → código para la web | E1 | Eduardo | F3 | SEG | 3.1 |
| 3.3a | `qr-approval` Android (lector, firma, ECIES, aprobación con passkey) | E3 | Alberto | F3 | FUN | 3.2 |
| 3.3b ∥ | `QrApproval` iOS | E4 | Luis | F3 | FUN | 3.2 |
| 3.4 ∥ | `qr-login` web (regenera al vencer, `approved(code)`) | E5 | René | F3 | FUN | 3.2 |
| 3.5 | Fido2Bank BFF canjea el código → cookie `HttpOnly` | E5 | René | F3 | SEG | 3.4 |
| 3.6a | App de referencia Android (Compose) + AAR interno | E3 | Alberto | — | HAB | 3.3a |
| 3.6b ∥ | App de referencia iOS (SwiftUI) + SPM interno | E4 | Luis | — | HAB | 3.3b |
| 3.7 ∥ | Paquete npm interno + modo B para webs de clientes | E5 | René | F3 | HAB | 3.5 |
| 3.8 | Ambientes Dev / QA / Prod + CI con vectores | EC | Eduardo | — | HAB | — |
| 3.9 | Pruebas de punta a punta F1, C1, F3 con 2 clientes + guía de integración mínima | EC | Alberto | F1, C1, F3 | HAB | 3.6a, 3.6b, 3.7 |
| 3.10 | Alta del cliente 0 y del cliente piloto | E2 | Eduardo | C4 | HAB | 3.9 |

### H4 · 1.0
| Orden | Tarea | Épica | Resp. | Func. | Tipo | Depende de |
|---|---|---|---|---|---|---|
| 4.1 | Push de aprobación (dos canales, `push_ttl`, token en el siguiente uso de la passkey) | E1 | Eduardo | F4 | FUN | H3 |
| 4.2a | `push-approval` Android | E3 | Alberto | F4 | FUN | 4.1 |
| 4.2b ∥ | `PushApproval` iOS | E4 | Luis | F4 | FUN | 4.1 |
| 4.3 ∥ | `push-login` web | E5 | René | F4 | FUN | 4.1 |
| 4.4 | Recuperación y gestión de dispositivos en el backend nuevo | E1 | Eduardo | C2, C3 | FUN | H3 |
| 4.5a | C2/C3 + Play Integrity en Android | E3 | Alberto | C2, C3 | SEG | 4.4 |
| 4.5b ∥ | C2/C3 + App Attest en iOS | E4 | Luis | C2, C3 | SEG | 4.4 |
| 4.5c ∥ | C2/C3 en web | E5 | René | C2, C3 | FUN | 4.4 |
| 4.6 | Consola de la mesa de control (privada, SSO + FIDO2, roles, doble aprobación, verificación de dominio, bóveda) | E2 | Eduardo | C4 | SEG | H3 |
| 4.7 | Certificación FIDO2 Server, pentest, observabilidad | E1 | Eduardo | — | SEG | 4.1–4.5 |
| 4.8 | Versionado común, documentación pública, aviso de privacidad | EC | Alberto | — | HAB | 4.7 |
| 4.9a | Retirar el API prototipo | E1 | Eduardo | — | HAB | 4.8 |
| 4.9b ∥ | Retirar la app KMP | E3 | Alberto | — | HAB | 4.8 |
| 4.9c ∥ | Fido2Bank sobre el SDK | E5 | René | — | HAB | 4.8 |

### H5 · Después (Backlog, sin orden)
F5 llave física (E1, E3, E4, E5) · Modo A (E1, E5) · Portal de autoservicio (E2).

## 6. Resumen
| Épica | Tareas nuevas |
|---|---|
| E0 Prototipo | 10 |
| EC Contratos y calidad | 8 |
| E1 Backend multicliente | 16 |
| E2 Mesa de control | 4 |
| E3 SDK Android | 8 |
| E4 SDK iOS | 7 |
| E5 SDK web | 9 |
| **Total** | **62** (+ 5 hitos, + backlog H5) |

## 7. Al aprobar, se hace en este orden
1. Avisar al dueño del proyecto y agregar a Luis como miembro.
2. Agregar la sección "En revisión" y los campos (o aplicar el plan B).
3. Crear los 5 hitos.
4. Crear las tareas de H0 y H1 primero (son las que se trabajan ya); las de H2–H4 en el Backlog.
5. Ajustar las 4 tareas abiertas existentes (sección 4).

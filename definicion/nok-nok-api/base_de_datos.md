# Base de datos de Nok Nok · inventario y forma de trabajo

> 09/12/2026. Regla de Alberto: **siempre respaldo antes de cualquier cambio → trabajar en réplica → aplicar a Dev solo con autorización y ya probado.**

## Qué base usa
| | Servidor | Base | Usuario | Estado |
|---|---|---|---|---|
| **Dev = QA** (IIS :8013 / :8016). Alberto confirma (09/12) que es la misma base: no se han cambiado cadenas de conexión | `18.119.255.163:5432` | `dbellave` | `app_dbellave` (**superusuario**) | **En uso**. Conexión desde la Mac ✅ (10/12) |
| `appsettings.json` versionado en git (enero) | `ellavedev.postgres.database.azure.com:5432` | `dbellave` | `postgres` (superusuario) | **Servidor dado de baja** (el DNS ya no resuelve). ⚠️ **Usa la misma contraseña que `app_dbellave` en el servidor actual**, y esa contraseña está en el historial de git y en el chat del 10/12: **rotarla** |

- Motor: **PostgreSQL**. Esquemas: `autenticacion` (identidades, usuarios, passkeys, challenges, dispositivos, enlace, recuperación) y `websocket` (conexiones y eventos del socket).
- Scripts SQL del repo (ya aplicados en el servidor): `AuthenticationServer/AuthenticationServer/DataBase/Scripts/` (`device_link_session.sql`, `device_link_register.sql`, `account_recovery.sql`) y `DeviceLinkSocket/DataBase/Scripts/websocket_device_link.sql`.
- La cadena de conexión real vive en el `appsettings.json` **del servidor** (no en git). En la Mac no hay credenciales vigentes.

## Servidor (consultado en solo lectura · 10/12/2026)
- **PostgreSQL 15.5** (Debian) · base `dbellave` **438 MB** · conexión desde la Mac ✅ (credenciales en `~/.pgpass`, permisos 600).
- **Base compartida con otros productos: 34 esquemas.** Los más grandes no son de Nok Nok: `case_files` (293 MB), `registro` (114 MB), `tramites`, `workflow`, `workflow_expedientes`, `listas_negras`, `openpay`, `conekta`, `mesa_control*`… **Nok Nok solo usa `autenticacion` (8 tablas, 472 kB) y `websocket` (2 tablas, 176 kB).**
- ⚠️ **`app_dbellave` es SUPERUSUARIO** y puede escribir en los 34 esquemas. **Decisión (10/12): se queda así en Dev**; anotación: QA/producción y el backend nuevo usan un **usuario dedicado** con permisos limitados a los esquemas de Nok Nok.
- Detalle crudo (columnas, llaves, índices, funciones): [`esquema_noknok_20261210.txt`](esquema_noknok_20261210.txt).

## Esquema de Nok Nok
```
autenticacion.identities (52)  ← raíz: una "identidad" por instalación/navegador
 ├─ users (9)              email ÚNICO, passwordhash/salt PBKDF2-HMAC-SHA256 100k
 ├─ identityuser (1)       relación identidad ↔ usuario (casi sin uso)
 ├─ fido2credentials (1)   credentialid, publickey, signcount, aaguid
 ├─ challenges (176)       challengetoken, challengetype, dateexpire, isused
 ├─ devices (82)           devicename/type, os, appversion, brand, pushtoken, linksessionid → device_link_session
 ├─ device_link_session (56)  challenge ÚNICO, status PENDING/LINKED/EXPIRED/CANCELED, expiresat
 │    └─ trigger trg_device_link_session_status → websocket.notify_device_link_status (pg_notify)
 └─ account_recovery (0)   tokenhash ÚNICO, channel EMAIL/SMS, status, conteos de lo revocado
websocket.socket_connection (20) → device_link_session · status, closereason, pushstatus/messageid/error
websocket.socket_event (51)      → socket_connection
```
Todas las tablas cuelgan de `identities` con `ON DELETE CASCADE` (borrar una identidad borra su usuario, passkeys, challenges, dispositivos y recuperación). 20 funciones/procedimientos en `autenticacion` y 8 en `websocket`.

### Observaciones para el producto
| Tema | Hoy | Para el SDK / multi-cliente |
|---|---|---|
| **Tenant** | No existe: `users.email` es único global | Agregar `tenant` y `tenantid` (email único **por tenant**) |
| **Passkey ↔ dispositivo** | `fido2credentials` no sabe en qué dispositivo se creó | Para F3/F4 ("la passkey de *este* celular") conviene `deviceid` y tipo de autenticador (plataforma / llave física, transports) |
| **`credentialid`** | Sin índice único | Índice único (`credentialid` debe ser único por RP ID) y búsqueda por él en el login |
| **RP ID** | No se guarda con la credencial | Guardar el RP ID con que se creó (una passkey solo sirve con ese RP ID; con modelos A/B es obligatorio) |
| **Challenges** | Sin índice por `identityid`; sin limpieza de vencidos | Índice y limpieza periódica |
| **Usuario del API** | Superusuario de una base compartida (se queda en Dev, 10/12) | Usuario dedicado con permisos solo sobre sus esquemas (sin DDL) en QA/producción y en el backend nuevo, con base propia |

### Dependencias (revisado 10/12/2026)
- **Datos semilla: ninguno.** Las 10 tablas se llenan solas con el flujo (alta → identidad → usuario → challenges → passkey → dispositivos). Todas las llaves foráneas son internas; ningún esquema ajeno apunta a Nok Nok. Una base limpia sirve para crear una identidad desde cero.
- **Extensiones:** `uuid-ossp` (los `DEFAULT uuid_generate_v4()`); `pgcrypto` existe en el servidor pero Nok Nok no la usa.
- **Única dependencia externa:** el API (OTP por correo/SMS, alta y recuperación) llama `mesa_configuracion.transformar_parametros()`, función de **otro producto** que lee `mesa_configuracion.parametros_configuracion`. De ahí sale `vtokenauth_o`: `1` = OTP en modo desarrollo (no envía), otro valor = OTP real vía Fielnet (en el servidor vale `2`). Si falta la función, el OTP falla.
  - En la réplica: crear un **stub** `mesa_configuracion.transformar_parametros()` con las mismas columnas y `vtokenauth_o='1'` (sin copiar las llaves ni tokens de esa tabla).
  - **Se queda (decisión 10/12):** Fielnet es quien tarifica el OTP. El backend nuevo, con base propia, la lee con un usuario de solo lectura limitado a esa función.

## Herramientas en la Mac
| Herramienta | Estado |
|---|---|
| `pg_dump`, `pg_restore`, `psql`, `pg_dumpall` 18.4 | ✅ vienen con pgAdmin: `/Applications/pgAdmin 4.app/Contents/SharedSupport/` |
| pgAdmin 4 | ✅ instalado |
| Docker 29 (réplica) | ✅ contenedor `noknok-pg15`: PostgreSQL 15.5 en `127.0.0.1:5432`, volumen `noknok_pg15_data`, base `noknok_replica`, dueño `noknok_app` (sin superusuario), `uuid-ossp`. Credenciales en `~/.pgpass`. CLI: `/Applications/Docker.app/Contents/Resources/bin/docker` |

## Flujo de trabajo
```
1. Respaldo        pg_dump -Fc -n autenticacion -n websocket (solo lo de Nok Nok, la base es compartida)  →  dbellave_noknok_AAAAMMDD_HHMM.dump  (+ pg_restore --list)
2. Réplica         PostgreSQL 15 en Docker (misma versión que el servidor) + extensión uuid-ossp  ←  pg_restore del respaldo
3. Cambios         scripts versionados (migración + reversa) probados en la réplica, con la API local apuntando a ella
4. Autorización    Alberto revisa el script y el resultado
5. Dev (= QA)      avisar al equipo (Eduardo, René) → respaldo nuevo → aplicar script en horario acordado → verificar API/socket/web/apps → registrar en este archivo
```
- Los respaldos contienen datos de usuarios: guardarlos **fuera de OneDrive y de git**, cifrados (p. ej. volumen cifrado o `age`/`gpg`) y borrarlos cuando ya no se necesiten.
- Credenciales: en `~/.pgpass` (permisos `600`), nunca en el chat, en scripts ni en archivos versionados.
- Solo lectura sobre el servidor para revisar; nada de DDL/DML fuera del paso 5.

## Pendiente para empezar
1. ~~Confirmar cuál es la base de Dev~~ ✅ Es la misma de QA (`18.119.255.163`). **Cualquier cambio en Dev afecta a QA y al equipo**: solo scripts compatibles hacia atrás (agregar tablas/columnas, no renombrar ni borrar) y con aviso previo.
2. ~~Credenciales~~ ✅ en `~/.pgpass` (10/12). Pendiente: un usuario de **solo lectura** para revisar y respaldar.
3. ~~Réplica~~ ✅ montada (10/12), vacía. Falta: respaldo del servidor y carga (¿con datos o solo estructura?).
4. ~~Versión del servidor~~ ✅ PostgreSQL 15.5.

## Bitácora de cambios
| Fecha | Base | Cambio | Respaldo previo | Autorizó |
|---|---|---|---|---|
| — | — | — | — | — |

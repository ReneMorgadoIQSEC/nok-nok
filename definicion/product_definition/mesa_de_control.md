# Mesa de control (plano de administración) de Nok Nok

> **11/12/2026 (DEC-30):** se simplifica a **panel de control** sin revisores: no aplican los **roles (RBAC)** ni la **doble aprobación**. Siguen vigentes el plano separado y privado, la llave FIDO2 para entrar, la verificación automática de dominio, el historial y la bóveda. El detalle vigente está en `hu/HU-C4-mesa-de-control.md`.

> 09/12/2026 · Propuesta · **Responsable: Eduardo** (10/12/2026). Objetivo: dar de alta y configurar clientes (tenants) **sin publicar ni redesplegar**, en un lugar **muy seguro**.

## Qué se administra
| Dato | Ejemplos | Sensibilidad | Dónde vive |
|---|---|---|---|
| Configuración del tenant | modo A/B, RP ID, orígenes web, paquete + hash Android, TeamID.bundle iOS, vigencias (QR/push), métodos habilitados (F1–F5) | **Crítica para la seguridad** (un origen o app malicioso permite *phishing* de passkeys) aunque no es secreta | BD (esquema propio, versionado) |
| Credenciales del tenant | `apiKey` pública, secretos de servidor a servidor | Secreto | Solo el **hash** en BD; el valor se muestra una vez |
| Secretos operativos | cuenta de servicio Firebase por tenant, llaves de firma/cifrado del QR, cadenas de conexión | **Secreto alto** | Bóveda de secretos / HSM, nunca en BD ni en `appsettings` |
| Auditoría | quién cambió qué, antes/después, desde dónde | Integridad | Registro *append-only* + copia a SIEM |

## Alternativas de arquitectura (de más a menos segura)

### 1. Plano de control separado y privado ⭐ recomendada
- **Servicio aparte** (`NokNok.Admin`: API + web) que **no se publica a internet**. El API público solo **lee** la configuración (usuario de BD de solo lectura sobre ese esquema).
- **Acceso por red privada / Zero Trust:** VPN corporativa o un proxy con identidad (Microsoft Entra Application Proxy, Cloudflare Access, Tailscale). Sin acceso desde internet abierto.
- **Login con SSO corporativo (Entra ID / Google Workspace)** + **MFA resistente a phishing: llaves FIDO2** (usamos nuestro propio producto) y passkeys; prohibido SMS/OTP para administradores.
- **Propagación sin redespliegue:** al guardar, el admin escribe en BD y avisa con `pg_notify` (el mismo mecanismo que ya usa el socket); el API público invalida su caché y los `.well-known` dinámicos se regeneran.
- ✅ Mínima superficie de ataque, separación de privilegios, ya encaja con la infraestructura actual (IIS + PostgreSQL + pg_notify).
- ❌ Requiere montar el acceso privado y otro despliegue.

### 2. Admin expuesto detrás de un proxy con identidad
- Mismo servicio separado, pero publicado en internet **detrás de** Cloudflare Access / Entra App Proxy / Google IAP, más lista de IPs permitidas.
- ✅ Más cómodo (sin VPN). ❌ Más expuesto que la 1; depende de que el proxy esté bien configurado.

### 3. Producto de terceros para la parte de identidad del admin
- Usar un IdP (Entra ID, Keycloak autoalojado) para usuarios, roles y MFA del admin, y que la mesa de control solo implemente la configuración de tenants.
- ✅ No reinventar autenticación de administradores. Complementa a la 1 o la 2.

### ❌ No recomendado
- **Endpoints de admin dentro del API público** (aunque tengan rol): cualquier falla del API expone la configuración de todos los clientes.
- **Editar `appsettings` / archivos en el servidor** (como hoy con `PassKey:Origins`): requiere publicar, no deja auditoría y mezcla secretos con configuración.

## Bóveda de secretos (de más a menos segura)
| Opción | Cuándo | Notas |
|---|---|---|
| **Azure Key Vault Managed HSM** / **AWS CloudHSM** | Producción con clientes financieros | Llaves en HSM FIPS 140-2/3 nivel 3; las llaves no salen del HSM |
| **Azure Key Vault (Premium)** / **AWS Secrets Manager + KMS** | Recomendado para empezar | Ya hubo infraestructura en Azure; acceso con identidad administrada (sin contraseñas en el servidor); rotación y auditoría incluidas |
| **HashiCorp Vault** (autoalojado) | Si se quiere independencia de nube / on-premise | Potente (secretos dinámicos para PostgreSQL), pero hay que operarlo y protegerlo |
| **Almacén de Windows / CNG** (lo actual para las llaves del QR) | Solo para llaves en el mismo servidor | Bueno para llaves no exportables; no sirve para distribuir secretos por tenant |

**Reglas:** el API obtiene secretos de la bóveda con identidad de máquina (Managed Identity / IAM role), nunca con una contraseña en un archivo. Las cadenas de conexión actuales en `appsettings.json` se mueven a la bóveda y **se rotan** (la de enero ya está en el historial de git).

## Controles obligatorios
| Control | Detalle |
|---|---|
| **Roles mínimos (RBAC)** | `lector` (consulta), `operador` (crea tenants en borrador), `seguridad` (aprueba y activa), `auditor` |
| **Doble aprobación (4 ojos)** | Agregar/cambiar orígenes, apps, RP ID o modo de un tenant requiere que **otra persona** lo apruebe antes de activarse |
| **Verificación de propiedad del dominio** | Antes de activar un origen o un RP ID del cliente: reto DNS (registro TXT) o archivo en su `.well-known`. Evita que alguien registre un dominio ajeno |
| **Validaciones** | Orígenes solo `https`, sin comodines; hashes Android con formato válido; TeamID/bundle válidos |
| **Re-autenticación (step-up)** | Toda operación sensible pide de nuevo la llave FIDO2 |
| **Auditoría inmutable** | Quién, qué, antes/después, IP; tabla *append-only* + envío a SIEM; alertas por cambios de seguridad |
| **Versionado y reversa** | Cada cambio crea una versión; se puede regresar a la anterior |
| **Ambientes separados** | QA y producción con mesas de control, bases y llaves distintas |
| **Sesiones cortas** | Sesión del admin de minutos/horas, sin "recordarme", sin cuentas compartidas |
| **Base de datos** | Esquema `control` con su propio usuario de escritura; el API público con usuario de solo lectura; cifrado en reposo y respaldos |

## Hacia después: portal de autoservicio para clientes
Que cada cliente administre sus propios orígenes/apps/llaves **dentro de su tenant**. Va **separado** de la mesa de control interna, con los mismos controles (SSO del cliente, FIDO2, verificación de dominio, aprobación por Nok Nok de los cambios de seguridad).

## Encaje con lo actual
- Hoy todo está en `appsettings` (`PassKey:Domain/Origins`, `Socket:AllowedOrigins`, `DeviceLink`) y los `.well-known` son archivos fijos en IIS.
- Primer paso pequeño: tabla `tenant` + `tenant_origin` + `tenant_app` + `audit_log`, `ResolveRpId` leyendo de ahí con caché, `.well-known` dinámicos, y una consola mínima (opción 1) para el equipo interno.

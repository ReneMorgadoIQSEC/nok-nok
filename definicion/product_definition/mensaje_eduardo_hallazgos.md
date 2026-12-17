# Mensaje para Eduardo · hallazgos del API y la BD para el SDK multicliente

> 10/12/2026 · Listo para pegar (Teams/correo). Sin contraseñas ni datos sensibles. Detalle técnico en `mvp_multicliente.md` y `../nok-nok-api/base_de_datos.md`.

---

Eduardo, buen día. Revisé la rama `NokNokQA` del API, el socket y la base (`dbellave`, solo lectura) para preparar el producto como **SDK para terceros** (web: René, Android: Alberto, iOS: Luis Vega). Aclaro de entrada: **lo que tenemos es un prototipo**, así que esto no es una lista de fallas para corregir ya; la mayoría se resuelve en las fases del backend nuevo. Te comparto lo que encontré, ordenado por prioridad. Nada de esto es urgente de hoy para mañana salvo lo marcado 🔴, y con gusto lo vemos en una llamada.

**🔴 Seguridad (antes de cualquier cliente)**
1. **Ningún endpoint exige el JWT.** `AddJwtBearer` está configurado y `UseAuthorization` también, pero ningún controlador tiene `[Authorize]`, así que todo el API es anónimo. Además el JWT solo lleva `jti = identityId` y dura 2 min. (Esto aplica al API actual; en el diseño nuevo no habrá JWT de sesión, ver abajo.)
   - Propuesta: `[Authorize]` en todo lo que no sea alta, login u OTP, y que el `identityId` salga del token y no del body (`LinkQr`, `OptionsPassKey`, `RegisterPassKey`, `GetCredentials`, `DeleteCredential`).
2. **`ConfirmLink` no valida que el teléfono sea de la cuenta del QR**: cualquier teléfono con la app aprueba cualquier QR. Propuesta: que exija una **firma de passkey** del teléfono sobre el challenge del QR, de una credencial de la misma identidad del QR (como `ValidatePassKey`).
3. **Nota sobre el usuario de base:** el API se conecta como superusuario (`app_dbellave`) a una base que comparten 34 esquemas de otros productos. En Dev se queda así por ahora; queda anotado que para QA/producción y el backend nuevo se usa un **usuario dedicado** con permisos limitados a los esquemas de Nok Nok.
4. **Cambiar la contraseña de la base:** es la misma que estaba en el `appsettings.json` de enero (versionado en git) y la que usaba el servidor de Azure. Además, sacar `appsettings.json` del repo (`git rm --cached` + `.gitignore`). La contraseña se la pasamos por un canal seguro a quien la vaya a cambiar.
5. **Socket:** si `Socket:AllowedOrigins` está vacío, acepta cualquier origen (`DeviceLinkSocketHandler.cs:142`). Mejor rechazar si la lista está vacía.

**🔴 Bloqueos de las pruebas**
6. **`PassKey:Domain` en QA vale `localhost`**, por eso `RegisterPassKey` falla en Android e iOS ("RPID hash does not match"). Con `investigacion.iqsec.com.mx` funciona; los orígenes de las apps ya pasan (verificado con un script de diagnóstico).
7. **Push:** el socket manda con el proyecto Firebase `demollaveesttal` y las apps usan `journey-comercial`, así que el push no llega. Hay que unificar el proyecto.

**🟠 Para el multicliente: el backend se va a rediseñar**
Se decidió **rediseñar el backend para soportar multicliente desde el inicio**. El API actual se queda para QA y demos con los arreglos 1–7; lo siguiente son **requisitos para el diseño nuevo**, no cambios al API actual:
8. Hoy todo es global: dominio y orígenes (`PassKey`), orígenes del socket, Firebase, llaves del QR y `.well-known` fijos en IIS. En la base, `users.email` es único global y ninguna función recibe el cliente.
   - En el diseño nuevo:
     - tablas `client`, `client_origin`, `client_app`, `client_config` y `audit_log`;
     - RP ID, orígenes, `.well-known`, push y vigencias por cliente;
     - `clientid` en identidades, con correo único **por cliente**;
     - **base propia** de Nok Nok, con migraciones y usuario sin superusuario.
9. **OTP:** sigue leyendo su configuración de `mesa_configuracion.transformar_parametros()` porque Fielnet es quien tarifica; se queda así. En el diseño nuevo, con base propia, habría que leer esa función con un usuario de solo lectura limitado a ella.
10. **Base (para el diseño nuevo):** índice único en `fido2credentials.credentialid`. Guardar con la passkey el `rpid` y el `deviceid`. Limpiar `challenges` vencidos (hay 176 sin limpieza).
11. **Sin contraseña:** se decidió que la contraseña es del tercero y no se usará en Nok Nok. Habría que retirar `LoginWeb`, `LoginMobile`, `RecoverPassWord` y la contraseña en el registro y en `Recovery`; las columnas `users.password*` quedan sin uso. La prueba de vida queda **opcional** por cliente, el push podrá ir por el Firebase del cliente o por el de Nok Nok (configurable por cliente), y la vigencia del QR/push será 3 min como base (hoy 120 s), configurable por cliente hasta 30 s.
12. **Tokens en el diseño nuevo (sin JWT de sesión):**
   - **Enrolamiento:** el backend del tercero pide de servidor a servidor un token de enrolamiento de un solo uso; el SDK lo presenta una vez.
   - **Login y aprobaciones** (passkey en el celular, QR, push): se prueban con la firma de la passkey en ese momento.
   - **Al terminar:** el API genera un código de un solo uso; el backend del tercero lo canjea con su credencial y crea su propia sesión (como el *authorization code* de OAuth).
   - **Token push:** se actualiza en el siguiente uso de la passkey.
13. **Errores:** algunos 500 regresan detalles de PostgreSQL (tabla, constraint) y las fallas de validación FIDO2 salen como 500. Mejor un 400 con mensaje genérico.

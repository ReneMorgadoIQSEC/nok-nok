# HU-F5 · Inicio de sesión con llave física FIDO2

> **✅ Integrada en HU-F1 y HU-C1 (11/12/2026, DEC-18).** El registro y el login con llave física son parte de la fase 1 web: `enroll(userToken, 'security_key')` y `login(email, 'security_key', nonce)`. Este archivo queda como antecedente; el detalle vigente está en HU-F1 y HU-C1. La llave física en el celular (NFC/USB) queda para la fase 2.

| Versión | Fecha | Hito | Épicas | Sustituye |
|---|---|---|---|---|
| 2.1 | 10/12/2026 | H5 Después | E1 · E5 · E3 · E4 | — (nueva; está en la propuesta comercial) |

> Funcionalidad de **H5**: se detalla lo necesario para no cerrarle la puerta en el diseño de H1–H4.

## Historias
- **Usuario final:** Como usuario de alto riesgo (administrador, operador), quiero usar una llave física (USB o NFC), para tener un factor que no se puede clonar ni depende de mi celular.
- **Integrador:** Como tercero, quiero permitir llaves físicas con la misma API del SDK y, si quiero, restringir los modelos aceptados.

## Decisiones que aplican
DEC-01 RP A/B · DEC-09 tokens · DEC-16 un solo celular (⚠️ ver pregunta abierta 1).

## Lo que el diseño de H1–H4 debe dejar listo
- `credential.tipo` (`PLATFORM` / `SECURITY_KEY`), `aaguid` y `transports` en el modelo de datos.
- `auth_request` admite canal `SECURITY_KEY`.
- El canje del código reporta `method: SECURITY_KEY`.

## Alcance (H5)
### API
- Opciones de registro con `authenticatorAttachment: cross-platform`, `residentKey: required`, `userVerification: required` (llave con PIN).
- Login por llave en la web: `POST /v1/auth/security-key/options` (`email`) → `allowCredentials` de las llaves del usuario → verificar → código.
- Opcional por cliente: verificación de atestación con **MDS3 de la FIDO Alliance** y lista de modelos permitidos.

### SDK web
`registerSecurityKey(token)` · `loginWithSecurityKey(email)` con WebAuthn `cross-platform`. Modo B: en la página alojada de Nok Nok o por Related Origin Requests.

### SDK Android / iOS
Android: Credential Manager con llave NFC/USB. iOS: `ASAuthorizationSecurityKeyPublicKeyCredentialProvider`.

### Panel de control
`security_keys` (sí/no), `attestation_required` (sí/no), lista de AAGUID permitidos.

## Criterios de aceptación
1. Una llave registrada inicia sesión en la web sin celular.
2. Con atestación exigida, una llave fuera de la lista es rechazada al registrar.
3. Solo se aceptan llaves con PIN (*user verification*).

## Preguntas abiertas
1. Con DEC-16 (un solo celular), ¿las llaves físicas cuentan aparte del celular? ¿Cuántas por usuario?
2. ¿Cómo se registra la primera llave (con token del tercero + OTP, como F1)?
3. ¿Modelos soportados/recomendados (YubiKey 5, Feitian…) y se exige atestación?

## Estado del prototipo
Fido2NetLib no restringe el tipo de autenticador y guarda el AAGUID; sin probar con llaves reales; las apps fuerzan autenticador de plataforma; sin opción en la web.

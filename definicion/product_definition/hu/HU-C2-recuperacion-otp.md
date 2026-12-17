# HU-C2 · Recuperación de cuenta (cambio o pérdida de celular) — ⚫ RETIRADA

> **⚫ Retirada (11/12/2026).** La recuperación es: entrar con el login del cliente, quitar el método o celular perdido (HU-C3) y habilitar o vincular otro (HU-F1 / HU-M1). No hay camino solo con OTP. Este archivo queda como antecedente.

| Versión | Fecha | Hito | Épicas | Sustituye |
|---|---|---|---|---|
| 2.1 | 10/12/2026 | H4 1.0 | E1 (Eduardo) · E3 (Alberto) · E4 (Luis) | HU-005 |

## Historias
- **Usuario final:** Como usuario que perdió o cambió su celular, quiero registrar el nuevo y que el anterior deje de servir, para seguir entrando sin contraseña y de forma segura.
- **Integrador:** Como tercero, quiero que el cambio de celular use el mismo flujo del SDK que el alta, sin pantallas extra.

## Decisiones que aplican
DEC-09 tokens · DEC-11 OTP vía Fielnet · DEC-14 token del tercero + OTP · DEC-16 un solo celular.

## Propuesta: la recuperación **es** un re-enrolamiento
Con DEC-14 (el tercero garantiza la identidad **y** Nok Nok verifica con OTP) y DEC-16 (un solo celular), recuperar la cuenta es hacer **HU-F1 en el celular nuevo**:
1. El usuario entra al sistema del tercero en el celular nuevo (con el login del tercero).
2. El tercero pide un token de enrolamiento (`POST /v1/enrollments`).
3. El SDK corre `enroll(token)`: OTP → (prueba de vida) → passkey nueva.
4. Al completar, el API **revoca el celular anterior** (y su passkey), **cancela solicitudes QR/push abiertas** y avisa al correo.

Así no existe un camino de recuperación "solo con OTP" que se salte la garantía del tercero.

> El endpoint `/Recovery/*` del prototipo (correo + OTP, sin el tercero) **no pasa al backend nuevo**, salvo que se decida lo contrario (pregunta abierta 1).

## Alcance por pieza
### API (E1)
- Sin endpoints nuevos: usa los de HU-F1.
- En `POST /v1/enrollment/passkey`, si había celular activo: en una sola transacción, `device` anterior → `REVOKED`, borrar su `credential`, `auth_request` abiertas → `CANCELED`; evento de seguridad + correo "Se registró un nuevo celular en tu cuenta".
- `POST /v1/auth/codes/redeem` devuelve `method: ENROLLMENT` y `replacedDeviceId` para que el tercero pueda avisar o cerrar sesiones.

### SDK Android (E3) / SDK iOS (E4)
- Mismo `enroll(token)`. Si el servidor informa que se reemplazará un celular, emite `ReplacingDevice(modelo)` para que la UI avise antes de crear la passkey.

### App de referencia
"¿Cambiaste de celular?" → login del tercero → aviso "Tu celular anterior (iPhone 12) dejará de funcionar" → OTP → passkey → listo.

## Errores
Los de HU-F1. Adicional: el usuario cancela tras el aviso de reemplazo → `NN-CANCELED`, el celular anterior sigue activo.

## Casos límite
- El celular anterior está en manos de otra persona: al registrar el nuevo, el anterior queda revocado de inmediato y sus solicitudes canceladas.
- El usuario ya no tiene acceso a su correo/teléfono: no puede pasar el OTP → lo resuelve el tercero (actualiza el dato en `POST /v1/enrollments`).

## Criterios de aceptación
1. Cambiar de celular exige token del tercero **y** OTP.
2. Al completar, el celular anterior no puede iniciar sesión ni aprobar QR/push.
3. Las solicitudes abiertas del celular anterior quedan canceladas.
4. El usuario recibe aviso por correo del cambio.

## Fuera de alcance
Recuperación solo con OTP sin el tercero · cambio de contraseña (DEC-02).

## Preguntas abiertas
1. ¿Se conserva una recuperación **solo con OTP** (sin el tercero) para usuarios que no pueden entrar al sistema del tercero? Propuesta: no; la recuperación del login es responsabilidad del tercero.
2. ¿El tercero necesita un webhook "celular reemplazado" además del dato en el canje?

## Estado del prototipo
`/Recovery/Start`, `VerifyCode`, `OptionsPassKey`, `RegisterPassKey` listos en `NokNokQA` (correo/SMS + OTP, revoca passkeys y dispositivos, regresa JWT, permite cambiar contraseña); **sin desplegar** en QA; sin pantallas en app ni web.

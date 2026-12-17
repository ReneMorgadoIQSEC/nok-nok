# HU-C3 · Métodos del usuario (listar y quitar passkeys, llaves y celular)

| Versión | Fecha | Fase | Piezas | Sustituye |
|---|---|---|---|---|
| 3.0 | 11/12/2026 | 1 · Web | API (Eduardo) · SDK web (René) · backend del cliente | v2.1 (gestión del celular) |

## Historias
- **Usuario final:** Como usuario, quiero ver qué passkeys y llaves tengo habilitadas y quitar las que ya no uso, para que nadie entre con una llave que perdí.
- **Integrador:** Como cliente, quiero listar y quitar los métodos de mi usuario con el SDK, usando el mismo `userToken` del enrolamiento.
- **Fase 2:** el celular vinculado (HU-M1) aparece en la misma lista como `method: DEVICE` y se quita igual.

## Decisiones que aplican
DEC-19 `userToken` · DEC-20 resultado firmado · DEC-21 sin WS ni S2S.

## Precondiciones
El usuario tiene sesión en el sitio del cliente; el backend del cliente firma un `userToken` para su correo.

## Secuencia
```
Sitio cliente + SDK web                       API Nok Nok
 NokNok.list(userToken) ────────────────────► GET /v1/credentials        → [{ id, method, name, createdAt, lastUsedAt }]
 NokNok.remove(userToken, id) ──────────────► DELETE /v1/credentials/{id} → resultado firmado { event: REMOVED, id }
```

## Alcance por pieza

### API (Eduardo)
| Endpoint | Quién | Entrada | Salida |
|---|---|---|---|
| `GET /v1/credentials` | SDK web | `userToken` (header) | lista de credenciales activas del usuario |
| `DELETE /v1/credentials/{id}` | SDK web | `userToken` (header) | resultado firmado `{ event: REMOVED, method, credential.id }` |
| `DELETE /v1/user` | SDK web / móvil | `userToken` (header) | resultado firmado `{ event: USER_DELETED }`; borra el usuario, sus credenciales y su celular en Nok Nok |

Reglas:
- `list` y `remove` validan el `userToken` igual que HU-F1 (firma, `aud`, `exp`, `jti` de un uso; un `userToken` por operación).
- Solo se listan y quitan credenciales **de ese usuario y de ese cliente**; un `id` ajeno responde `404` (no revela que existe).
- Quitar = `credential.status = REMOVED` (no se borra el registro, por auditoría); deja de servir de inmediato y se cancelan sus `webauthn_request` abiertas.
- La lista nunca incluye `credentialId` ni llave pública; solo `id` de Nok Nok, tipo, nombre y fechas.
- **Nok Nok no manda correos** al agregar o quitar métodos: el cliente recibe el resultado firmado y avisa a su usuario si quiere.
- **Baja del usuario:** al cerrar su cuenta en el cliente, `DELETE /v1/user` borra sus datos personales y credenciales; solo quedan eventos de seguridad anonimizados.
- Se puede quitar el último método: el usuario sigue entrando con el login del cliente.
- **Fase 2:** el celular vinculado aparece con `method: DEVICE` y nombre "iPhone 12 · Nok Nok Authenticator" o "Pixel 8 · App Banco A". Quitarlo = `device.status = REVOKED`, cancela sus `auth_request` abiertas y deja de recibir push. El celular también puede quitarse a sí mismo (app authenticator: "Quitar cuenta"; SDK: `NokNok.unlinkDevice(account)`, `DELETE /v1/devices/{deviceId}`) con una petición firmada por su llave.

### SDK web (René)
| Función | Qué hace |
|---|---|
| `NokNok.list(userToken)` → `Promise<Credential[]>` | `{ id, method, name, createdAt, lastUsedAt }` |
| `NokNok.deleteUser(userToken)` → `Promise<string>` | Baja completa del usuario en Nok Nok |
| `NokNok.remove(userToken, id)` → `Promise<string>` | Quita la credencial; regresa el resultado firmado. Si es una passkey y el navegador lo permite, avisa al gestor que ya no existe (*Signal API*: `PublicKeyCredential.signalUnknownCredential`) |

UI opcional: lista "Tus métodos de acceso" con nombre, alta, último uso y botón "Quitar".

### SDK Android (Alberto) / SDK iOS (Luis) · fase 2
Las mismas `list`, `remove` y `deleteUser`, para el cliente que solo tiene app (cliente B).

### App de referencia (Fido2Bank)
"Seguridad" → lista de passkeys y llaves → "Quitar" con confirmación ("¿Quitar YubiKey 5 NFC? Ya no podrás entrar con ella").
Nota para el usuario: una passkey quitada puede seguir apareciendo en su gestor de contraseñas y una llave física conserva la credencial en su memoria; se borran desde el gestor o con la herramienta del fabricante.

## Errores
`NN-TOKEN` (token inválido o usado) · `404` (credencial inexistente o de otro usuario) · `NN-RATE`.

## Casos límite
- El usuario perdió su llave o su celular: entra con la contraseña del cliente, lo quita desde la lista y habilita o vincula otro (HU-F1 / HU-M1). **Esta es la recuperación**; HU-C2 se retira.
- Cerrar la cuenta en el sistema del cliente: el cliente llama `NokNok.deleteUser(userToken)`.

## Criterios de aceptación
1. Sin `userToken` válido no se lista ni se quita nada.
2. Un usuario solo ve y quita sus propias credenciales del cliente.
3. Una credencial quitada no inicia sesión (HU-C1) y un celular quitado no aprueba (HU-F3/F4) desde ese momento.
4. La lista muestra nombres legibles (del AAGUID) y nunca datos criptográficos.
5. `deleteUser` borra el usuario y todo lo suyo; después ninguna credencial ni celular de ese usuario funciona.

## Preguntas cerradas (11/12/2026)
1. Baja del usuario completo: sí, `DELETE /v1/user` con `userToken`.
2. Aviso por correo: no; avisa el cliente con el resultado firmado.

## Estado del prototipo
`GetCredentials` / `DeleteCredential` por `identityId` sin autenticación; la web tiene un switch de passkey.

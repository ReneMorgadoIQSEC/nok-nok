# fido2bank

SDK de navegador para el AuthenticationServer de Nok Nok. Se usa con `new Fido2Bank(...)`, como paquete npm o con una etiqueta `<script>`.

Los servicios viven en `https://investigacion.iqsec.com.mx:8013`. El socket del QR está en `wss://investigacion.iqsec.com.mx:8016/ws/device-link`.

## Uso

```js
import { Fido2Bank } from 'fido2bank';

const bank = new Fido2Bank({
  apiUrl: 'https://investigacion.iqsec.com.mx:8013',
  origin: 'https://localhost:3443',
});
```

`origin` es el origen de la página. Si se omite, el SDK usa `location.origin`, igual que la web del proyecto. Ese origen tiene que estar dado de alta en el servicio: `https://localhost:3443` en local, o el dominio de Railway.

El archivo para el navegador es `dist/fido2bank.js`. El de npm es `dist/fido2bank.mjs`. El uso de cada método está en [USO.md](USO.md).

## Métodos

| Método | Servicio |
|---|---|
| `createIdentity({ browserName, browserVersion, os })` | `POST /UserRegistration/CreateIndentityWeb` |
| `createUser({ identityId, deviceId, fullName, email, phoneNumber, password })` | `POST /UserRegistration/RegisterWeb` |
| `getIdentity(email)` | `GET /UserRegistration/GetIdentityIdByEmail/{email}` |
| `register({ email, identityId, type })` | `POST /Challenge/OptionsPassKey` y `POST /Authentication/RegisterPassKey` |
| `login({ email, identityId })` | `POST /Challenge/OptionsPassKeyLogin` y `POST /Authentication/ValidatePassKey` |
| `loginWithDevice({ identityId, channel: 'QR', onEvent })` | `POST /DeviceLink/LinkQr` y el socket |
| `linkDevice({ identityId, onEvent })` | El mismo QR de enlace |
| `listMethods({ identityId })` | `GET /Authentication/GetCredentials/{identityId}` |
| `removeMethod({ identityId, id })` | `POST /Authentication/DeleteCredential` |

Si ya llamaste `getIdentity`, pasa ese `identityId`. El SDK no vuelve a buscar el correo. Si lo omites, lo resuelve con `email`.

`type` puede ser `PASSKEY` o `SECURITY_KEY`. La llave física pide un autenticador externo; el servicio guarda la credencial igual que una passkey. El canal push no existe en este servicio.

El ejemplo para probarlo es el servidor de la raíz del repositorio.

## Desarrollo

```bash
npm install
npm test
```

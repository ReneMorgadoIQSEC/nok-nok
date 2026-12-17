# Uso de Fido2Bank

SDK de navegador para el AuthenticationServer. La clase es `Fido2Bank`. Corre en una página HTTPS cuyo origen esté dado de alta en el servicio. Ese origen define el `rpId` de la passkey.

El servicio no envía cabeceras CORS. El navegador no puede llamarlo directo. `apiUrl` tiene que ser un origen que sí acepte la página, por ejemplo un proxy del mismo sitio que reenvíe las rutas y ponga la cabecera `Origin` de la página.

## Incluirlo

Paquete:

```js
import { Fido2Bank, Fido2BankError } from 'fido2bank';
```

El módulo es `dist/fido2bank.mjs`. Los tipos están en `dist/fido2bank.d.ts`.

CDN. El archivo es `dist/fido2bank.js`. Publica `Fido2Bank` y `Fido2BankError` en `globalThis`.

```html
<script src="fido2bank.js"></script>
<script>
  const bank = new Fido2Bank({ apiUrl: location.origin });
</script>
```

## Constructor

```js
const bank = new Fido2Bank({
  apiUrl: location.origin,
  eventsUrl: 'wss://investigacion.iqsec.com.mx:8016/ws/device-link',
  origin: location.origin,
});
```

| Opción | Obligatorio | Efecto |
|---|---|---|
| `apiUrl` | Sí | Base de las llamadas HTTP. Sin barra final. |
| `eventsUrl` | No | Socket del QR. Si se omite, usa el mismo host de `apiUrl`, esquema `wss` o `ws`, puerto `8016` y ruta `/ws/device-link`. |
| `origin` | No | Se manda en el cuerpo de las opciones de passkey. Si se omite, usa `location.origin`. Tiene que ser el origen real de la página y estar dado de alta. En local es `https://localhost:3443`. En Railway es el dominio del despliegue. |

El `rpId` lo calcula el servicio a partir de la cabecera `Origin` de la petición. El cuerpo `origin` debe coincidir con esa cabecera y con la página. Si la página está en otro host, el navegador rechaza la passkey.

## Identidad que se reutiliza

`createIdentity`, `createUser` y `getIdentity` devuelven `identityId` y `deviceId`. Guárdalos. `register`, `login`, `loginWithDevice`, `linkDevice`, `listMethods` y `removeMethod` aceptan `identityId`. Si lo pasas, no vuelven a buscar el correo. Si no lo pasas, lo resuelven con `email` mediante `getIdentity`.

`register` y `login` siguen exigiendo `email` aunque ya tengas `identityId`, porque el servicio lo pide en el cuerpo del reto.

## Alta

No verifica el correo. No envía código.

### `createIdentity({ browserName, browserVersion, os })`

`POST /UserRegistration/CreateIndentityWeb`.

Los tres campos son obligatorios.

```js
const identidad = await bank.createIdentity({
  browserName: 'Chrome',
  browserVersion: '120',
  os: 'macOS',
});
```

Respuesta: `{ identityId, deviceId }`. Los dos son UUID. Hay que pasarlos a `createUser`.

### `createUser({ identityId, deviceId, fullName, email, phoneNumber, password })`

`POST /UserRegistration/RegisterWeb`.

| Campo | Regla del servicio |
|---|---|
| `identityId` | UUID de `createIdentity`. Obligatorio. |
| `deviceId` | UUID de `createIdentity`. Obligatorio. |
| `fullName` | 3 a 100 caracteres. Solo letras, espacios y `áéíóúñ`. |
| `email` | Correo con `@` y dominio. |
| `phoneNumber` | Opcional. Si se envía, 10 dígitos. El SDK lo omite cuando viene vacío. |
| `password` | 8 a 100 caracteres, con al menos una letra y un número. |

```js
const usuario = await bank.createUser({
  identityId: identidad.identityId,
  deviceId: identidad.deviceId,
  fullName: 'Ana López',
  email: 'ana@banco.test',
  phoneNumber: '5512345678',
  password: 'clave1234',
});
```

Respuesta: `{ identityId, deviceId, email }`.

### `getIdentity(email)`

`GET /UserRegistration/GetIdentityIdByEmail/{email}`.

Para una cuenta que ya existe. El correo va en la ruta, codificado.

```js
const cuenta = await bank.getIdentity('ana@banco.test');
```

Respuesta: `{ identityId, deviceId }`. Si el servicio no trae `deviceId`, `deviceId` repite `identityId`.

## Registro de passkey o llave

### `register({ email, identityId, displayName, type })`

1. `POST /Challenge/OptionsPassKey` con `identityId`, `email`, `displayName` y `origin`.
2. `navigator.credentials.create`.
3. `POST /Authentication/RegisterPassKey` con `identityId`, `challenge` y la credencial en Base64 normal.

| Campo | Efecto |
|---|---|
| `email` | Obligatorio. |
| `identityId` | Opcional. Si falta, se busca con el correo. |
| `displayName` | Opcional. Si falta, se usa el correo. |
| `type` | `PASSKEY` por defecto. `SECURITY_KEY` pide un autenticador externo (`cross-platform`). El servicio guarda las dos como passkey. |

```js
const alta = await bank.register({
  email: usuario.email,
  identityId: usuario.identityId,
  displayName: 'Ana López',
  type: 'PASSKEY',
});
```

Respuesta: `{ identityId, challenge }`.

La página tiene que estar en un contexto seguro y el host tiene que coincidir con el `rpId` que devolvió el servicio. El reto del servicio llega en Base64 normal; el SDK lo decodifica antes de entregárselo al navegador.

## Inicio de sesión

### `login({ email, identityId })`

1. `POST /Challenge/OptionsPassKeyLogin` con `identityId`, `email` y `origin`.
2. `navigator.credentials.get`.
3. `POST /Authentication/ValidatePassKey` con `identityId`, `challenge` y la firma en Base64 normal.

Sirve para passkey y para llave física. El servicio tiene un solo reto de login.

```js
const entrada = await bank.login({
  email: usuario.email,
  identityId: usuario.identityId,
});
```

Respuesta: `{ identityId, challenge }`.

### `loginWithDevice({ email, identityId, channel, onEvent })`

Inicio con el celular. `channel` por defecto es `QR`.

`PUSH` lanza `NN-METHOD`: este servicio no envía notificaciones. Cualquier otro valor que no sea `QR` lanza `NN-VALIDATION`.

`QR` llama a `POST /DeviceLink/LinkQr` con `{ identityId }` y abre el socket.

```js
const sesion = await bank.loginWithDevice({
  email: usuario.email,
  identityId: usuario.identityId,
  channel: 'QR',
  onEvent: (evento) => console.log(evento.type, evento),
});
document.querySelector('#qr').src = sesion.qr;
const resultado = await sesion.finished;
```

### `linkDevice({ email, identityId, onEvent })`

Vincular el celular. Usa el mismo `POST /DeviceLink/LinkQr` y el mismo socket. La diferencia con el login es `sesion.kind`: `'link'` aquí, `'auth'` en `loginWithDevice`.

```js
const vinculo = await bank.linkDevice({
  identityId: usuario.identityId,
  onEvent: (evento) => console.log(evento.type),
});
```

### Sesión del QR

| Campo | Contenido |
|---|---|
| `kind` | `'auth'` o `'link'`. |
| `id` | `sessionId` del servicio. |
| `identityId` | Cuenta de la solicitud. |
| `qr` | Imagen `data:image/png;base64,...`. Se usa como `src` de un `img`. |
| `expiresAt` | Unix en segundos, si el servicio lo manda. |
| `expiresIn` | Segundos de vida, si el servicio lo manda. |
| `matchNumber` | Siempre `null`. Este servicio no usa número de coincidencia. |
| `finished` | Promesa. Se resuelve con el evento de éxito o se rechaza con `Fido2BankError`. |
| `cancel()` | Cierra el socket local. No hay un endpoint de cancelación. Rechaza `finished` con `NN-CANCELED`. |

El socket es `eventsUrl` más `?sessionId=` e `identityId`. El servicio solo acepta los orígenes dados de alta. Hoy esa lista incluye `https://localhost:3443` y `https://investigacion.iqsec.com.mx`.

`onEvent` recibe cada mensaje. El servicio manda `{ "type": "status", "status": "LISTENING" }`. El SDK copia `status` a `type`, así que `evento.type` es `LISTENING`, `LINKED`, `EXPIRED` o `CANCELED`.

| `type` | `finished` |
|---|---|
| `LISTENING` | Sigue esperando. Trae `sessionId` y, si viene, `expiresAt`. |
| `LINKED` | Se resuelve. `device` puede traer `deviceId`, `marca`, `modelo` y `os`. |
| `APPROVED` | Se resuelve. El servicio actual cierra el enlace con `LINKED`. |
| `REJECTED` | Se rechaza con `NN-CANCELED`. |
| `EXPIRED` | Se rechaza con `NN-EXPIRED` y el mensaje "El código venció." |
| `CANCELED` | Se rechaza con `NN-CANCELED`. Ocurre cuando se genera otro QR para el mismo usuario. |

Si el socket cierra antes de un resultado, el código de cierre se traduce así:

| Código | Mensaje |
|---|---|
| `4404` | No encontramos esta sesión del código QR. |
| `4409` | Este código QR ya no está pendiente. |
| `4410` | Este código QR ya venció. |
| `4001` | Se abrió otra conexión para este código QR. |
| `1001` | Se interrumpió la conexión. Genera un nuevo código QR. |
| `1000`, `1005` | Cierre normal. No cambia una espera que ya terminó. |

Esos cierres rechazan `finished` con `NN-EXPIRED` y `status` igual al código.

## Administración

### `listMethods({ email, identityId })`

`GET /Authentication/GetCredentials/{identityId}`.

```js
const metodos = await bank.listMethods({ identityId: usuario.identityId });
```

Cada elemento:

| Campo | Contenido |
|---|---|
| `id` | `fidoCredentialId`. Es el valor que pide `removeMethod`. |
| `method` | `'PASSKEY'`. El servicio no distingue la llave física en el listado. |
| `name` | `'Passkey'`. |
| `createdAt` | `dateCreate` del servicio, o cadena vacía. |

Si no hay credenciales, devuelve `[]`.

### `removeMethod({ email, identityId, id })`

`POST /Authentication/DeleteCredential` con `{ identityId, fidoCredentialId }`.

`id` es el `id` devuelto por `listMethods`.

```js
await bank.removeMethod({ identityId: usuario.identityId, id: metodos[0].id });
```

Respuesta: `{ identityId, id }`.

### `deleteUser()`

Este servicio no da de baja al usuario. La llamada siempre lanza `NN-METHOD` con el mensaje "Este servicio no da de baja al usuario." No hace ninguna petición.

## Errores

Los fallos son `Fido2BankError`. Tiene `code`, `message` y, cuando la respuesta HTTP existe, `status`.

```js
try {
  await bank.login({ email, identityId });
} catch (error) {
  if (error instanceof Fido2BankError) {
    console.log(error.code, error.message, error.status);
  }
}
```

| `code` | Cuándo |
|---|---|
| `NN-VALIDATION` | Falta un campo obligatorio, o `channel` no es `QR` ni `PUSH`. |
| `NN-CLIENT` | No hubo respuesta de red. Mensaje: "No se pudo conectar con el servicio." |
| `NN-NOT-SUPPORTED` | El navegador no tiene `credentials` o `WebSocket`, o el reto no trae `challenge`. |
| `NN-CANCELED` | La persona canceló el diálogo de la passkey, `cancel()` cerró el QR, o el socket avisó `REJECTED` o `CANCELED`. |
| `NN-DUPLICATE` | El navegador respondió `InvalidStateError`: esa passkey o llave ya está en el dispositivo. |
| `NN-FIDO` | El diálogo de la passkey falló por otra causa, o el servicio respondió `success: false` sin un `code` propio. Si el servicio manda `message`, ese texto se conserva. |
| `NN-EXPIRED` | El QR venció o el socket cerró con un código de la tabla anterior. |
| `NN-METHOD` | `channel: 'PUSH'` o `deleteUser()`. |
| `NN-INTERNAL` | La respuesta no es JSON, o faltan `identityId`, `deviceId`, `sessionId` o `qrImage`. |

Una respuesta con `success: false` usa `data.code` cuando viene. Si no viene, el código es `NN-FIDO` y el mensaje es `data.message`.

## Orden de una cuenta nueva

```js
const identidad = await bank.createIdentity({
  browserName: 'Chrome',
  browserVersion: '120',
  os: 'macOS',
});

const usuario = await bank.createUser({
  identityId: identidad.identityId,
  deviceId: identidad.deviceId,
  fullName: 'Ana López',
  email: 'ana@banco.test',
  phoneNumber: '5512345678',
  password: 'clave1234',
});

await bank.register({
  email: usuario.email,
  identityId: usuario.identityId,
  displayName: 'Ana López',
  type: 'PASSKEY',
});

await bank.login({
  email: usuario.email,
  identityId: usuario.identityId,
});
```

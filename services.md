para enlazar el dispositivo, después de llamar a LinkQr la web debe levantar un WebSocket con el sessionId que regresa ese servicio. Por ese socket la web se entera en tiempo real cuando el móvil confirma el enlace, cuando vence el QR o cuando se cancela.
URL: wss://investigacion.iqsec.com.mx:{PUERTO}/ws/device-link?sessionId={sessionId}&identityId={identityId} (el puerto se define al desplegar el socket; se los comparto).

Secuencia en la web:
POST /DeviceLink/LinkQr con {"identityId": "..."}: mostrar data.qrImage y guardar data.sessionId.
Abrir el WebSocket con sessionId e identityId (el mismo usuario que generó el QR).
Recibir los mensajes JSON del servidor (la web no necesita enviar nada).
El servidor cierra el socket solo al terminar (enlazado, vencido o cancelado).

Mensajes que llegan por el socket:
{"type":"status","status":"LISTENING","sessionId":"...","expiresAt":1794586779}: el socket ya está escuchando. expiresAt es Unix en segundos (para la cuenta regresiva).
{"type":"status","status":"LINKED","sessionId":"...","device":{"deviceId":"...","modelo":"Pixel 8","marca":"Google","os":"Android 15"}}: el dispositivo se enlazó. Mostrar los datos del dispositivo. Al móvil le llega una notificación push.
{"type":"status","status":"EXPIRED",...}: el QR venció; ofrecer generar uno nuevo.
{"type":"status","status":"CANCELED",...}: se generó otro QR para el mismo usuario; usar el socket del QR nuevo.

Códigos de cierre (event.code en onclose):
1000: cierre normal después de LINKED, EXPIRED o CANCELED.
4404: la sesión no existe o no pertenece a ese identityId.
4409: la sesión ya no está pendiente (ya se usó o se canceló).
4410: el QR ya venció antes de abrir el socket.
4001: se abrió otro socket para la misma sesión (este se reemplaza).
1001: el servidor se reinició; generar otro QR.

const API = 'https://investigacion.iqsec.com.mx:8013';
const SOCKET = 'wss://investigacion.iqsec.com.mx:PUERTO/ws/device-link';

async function iniciarEnlace(identityId) {
  const resp = await fetch(`${API}/DeviceLink/LinkQr`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identityId })
  });
  const { data } = await resp.json();
  document.querySelector('#qr').src = data.qrImage;

  const ws = new WebSocket(`${SOCKET}?sessionId=${data.sessionId}&identityId=${identityId}`);

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    switch (msg.status) {
      case 'LISTENING': iniciarCuentaRegresiva(msg.expiresAt); break;
      case 'LINKED':    mostrarDispositivoEnlazado(msg.device); break;   // { deviceId, modelo, marca, os }
      case 'EXPIRED':   mostrarQrVencido(); break;                       // ofrecer generar otro QR
      case 'CANCELED':  break;                                           // ya hay un QR más nuevo
    }
  };

  ws.onclose = (event) => {
    if (event.code !== 1000) console.warn('Socket cerrado', event.code, event.reason);
  };
}

Importante: el socket solo acepta conexiones desde los orígenes web permitidos (hoy https://localhost:3443 e https://investigacion.iqsec.com.mx). Si la web corre en otro dominio o puerto, avísenme para agregarlo.

ya está definido el puerto del WebSocket del enlace de dispositivo (8016). La URL final es:
WebSocket: wss://investigacion.iqsec.com.mx:8016/ws/device-link?sessionId={sessionId}&identityId={identityId}
Verificación del servicio: https://investigacion.iqsec.com.mx:8016/health

En el ejemplo de JavaScript del comentario anterior, la constante queda así:

const SOCKET = 'wss://investigacion.iqsec.com.mx:8016/ws/device-link';

Los mensajes (LISTENING, LINKED, EXPIRED, CANCELED) y los códigos de cierre no cambian. Recuerda que el socket solo acepta conexiones desde https://localhost:3443 e https://investigacion.iqsec.com.mx; si la web corre en otro origen, avísame para agregarlo.
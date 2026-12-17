import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';

const SERVICES = requiredEnv('UTILITIES_API_URL');
const SOCKET = requiredEnv('DEVICE_LINK_SOCKET_URL');
const PORT = Number(process.env.PORT ?? 3443);
const here = path.dirname(fileURLToPath(import.meta.url));
const sdkFile = path.resolve(here, 'fido2bank-sdk/dist/fido2bank.js');
const indexFile = path.join(here, 'index.html');
const tls = readTls();

const API_PREFIXES = ['/UserRegistration/', '/Challenge/', '/Authentication/', '/DeviceLink/', '/Utilities/'];

const server = tls ? https.createServer(tls, handle) : http.createServer(handle);
const sockets = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  const url = new URL(request.url, `http://localhost:${PORT}`);
  if (url.pathname !== '/ws/device-link') {
    socket.destroy();
    return;
  }
  sockets.handleUpgrade(request, socket, head, (client) => {
    const headers = {};
    const origin = pageOrigin(request.headers.origin);
    if (origin) {
      headers.Origin = origin;
    }
    const upstream = new WebSocket(`${SOCKET}${url.pathname}${url.search}`, { headers });
    const closeBoth = (code, reason) => {
      const safe = typeof code === 'number' && code !== 1005 && code !== 1006 && code !== 1015 ? code : 1000;
      const why = typeof reason === 'string' ? reason : Buffer.isBuffer(reason) ? reason.toString() : undefined;
      if (client.readyState === WebSocket.OPEN) {
        client.close(safe, why);
      }
      if (upstream.readyState === WebSocket.OPEN) {
        upstream.close(safe, why);
      }
    };
    upstream.on('open', () => {
      client.on('message', (data) => upstream.send(data));
      upstream.on('message', (data) => client.send(data.toString()));
    });
    upstream.on('close', closeBoth);
    client.on('close', closeBoth);
    upstream.on('error', () => closeBoth(1011, 'No se pudo escuchar el código QR'));
    client.on('error', () => closeBoth(1011, 'No se pudo escuchar el código QR'));
  });
});

const host = process.env.HOST?.trim() || (tls ? 'localhost' : '0.0.0.0');
server.listen(PORT, host, () => {
  const scheme = tls ? 'https' : 'http';
  console.log(`Ejemplo en ${scheme}://${host}:${PORT}`);
  console.log(`Servicios: ${SERVICES}`);
});

function handle(request, response) {
  const url = new URL(request.url, `http://localhost:${PORT}`);
  if (request.method === 'GET' && url.pathname === '/health') {
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ status: 'up' }));
    return;
  }
  if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
    return sendPage(response);
  }
  if (request.method === 'GET' && url.pathname === '/fido2bank.js') {
    return sendFile(response, sdkFile, 'text/javascript; charset=utf-8');
  }
  if (API_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
    return proxy(request, response, url);
  }
  response.writeHead(404);
  response.end('No encontrado');
}

function sendPage(response) {
  const html = fs.readFileSync(indexFile, 'utf8').replaceAll('__UTILITIES_API_URL__', SERVICES);
  response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(html);
}

function sendFile(response, file, type) {
  response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(response);
}

function proxy(request, response, url) {
  const target = new URL(`${url.pathname}${url.search}`, SERVICES);
  const headers = { Accept: 'application/json' };
  const origin = pageOrigin(request.headers.origin);
  if (origin) {
    headers.Origin = origin;
  }
  if (request.headers['content-type']) {
    headers['Content-Type'] = request.headers['content-type'];
  }
  const transport = target.protocol === 'http:' ? http.request : https.request;
  const upstream = transport(target, { method: request.method, headers }, (incoming) => {
    response.writeHead(incoming.statusCode ?? 502, {
      'Content-Type': incoming.headers['content-type'] || 'application/json',
    });
    incoming.pipe(response);
  });
  upstream.on('error', () => {
    response.writeHead(502, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ success: false, message: 'No se pudo conectar con el servicio.' }));
  });
  request.pipe(upstream);
}

function pageOrigin(value) {
  if (typeof value !== 'string' || !value.trim() || /[\r\n]/.test(value)) {
    return undefined;
  }
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return undefined;
    }
    return url.origin;
  } catch {
    return undefined;
  }
}

function readTls() {
  const cert = process.env.TLS_CERT?.trim();
  const key = process.env.TLS_KEY?.trim();
  if (!cert && !key) {
    return null;
  }
  if (!cert || !key) {
    console.error('Define TLS_CERT y TLS_KEY juntas, o ninguna para escuchar en HTTP.');
    process.exit(1);
  }
  return {
    cert: fs.readFileSync(path.resolve(cert)),
    key: fs.readFileSync(path.resolve(key)),
  };
}

function requiredEnv(name) {
  const value = process.env[name]?.trim().replace(/\/$/, '');
  if (!value) {
    console.error(`Falta la variable ${name}.`);
    process.exit(1);
  }
  return value;
}

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { Fido2Bank, Fido2BankError } from '../src/index.js';
import { creationOptions, requestOptions } from '../src/webauthn.js';

const API = 'https://api.test';

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function client(handlers, extra = {}) {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, init, body: init.body ? JSON.parse(init.body) : undefined });
    const parsed = new URL(url);
    const pathname = decodeURIComponent(parsed.pathname);
    const handler = handlers.find((item) => item.method === (init.method ?? 'GET') && pathname === item.path);
    if (!handler) {
      return jsonResponse({ success: false, message: 'No está' }, 404);
    }
    return handler.respond(calls.at(-1));
  };
  return {
    calls,
    bank: new Fido2Bank({
      apiUrl: API,
      origin: 'https://localhost:3443',
      fetch: fetchImpl,
      ...extra,
    }),
  };
}

const identity = {
  method: 'GET',
  path: '/UserRegistration/GetIdentityIdByEmail/ana@banco.test',
  respond: () => jsonResponse({
    success: true,
    message: 'Usuario encontrado.',
    data: { identityId: { identityId: 'id-1', deviceId: 'dev-1' } },
  }),
};

class FakeSocket {
  static last;
  constructor(url) {
    this.url = url;
    FakeSocket.last = this;
  }
  close() {
    this.onclose?.({ code: 1000 });
  }
  emit(message) {
    this.onmessage?.({ data: JSON.stringify(message) });
  }
}

const credential = {
  toJSON: () => ({
    id: 'cred',
    rawId: 'cred',
    type: 'public-key',
    response: {
      attestationObject: 'atto',
      clientDataJSON: 'client',
      authenticatorData: 'auth',
      signature: 'sig',
    },
  }),
};

const creation = {
  challenge: 'AQ',
  rp: { id: 'localhost', name: 'Nok' },
  user: { id: 'AQ', name: 'ana@banco.test', displayName: 'Ana' },
  pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
  authenticatorSelection: { userVerification: 'required' },
  timeout: 120000,
};

test('crea la identidad y registra al usuario', async () => {
  const { bank, calls } = client([
    {
      method: 'POST',
      path: '/UserRegistration/CreateIndentityWeb',
      respond: () => jsonResponse({
        success: true,
        message: 'Identidad creada correctamente.',
        data: { identityId: 'id-nueva', deviceId: 'dev-nueva' },
      }),
    },
    { method: 'POST', path: '/UserRegistration/RegisterWeb', respond: () => jsonResponse({ success: true, message: 'Usuario registrado.', data: {} }) },
  ]);

  assert.deepEqual(
    await bank.createIdentity({ browserName: 'Chrome', browserVersion: '120', os: 'macOS' }),
    { identityId: 'id-nueva', deviceId: 'dev-nueva' },
  );
  await bank.createUser({
    identityId: 'id-nueva',
    deviceId: 'dev-nueva',
    fullName: 'Ana López',
    email: 'ana@banco.test',
    phoneNumber: '5512345678',
    password: 'clave1234',
  });
  assert.equal(calls.at(-1).body.password, 'clave1234');
  assert.equal(calls.at(-1).body.phoneNumber, '5512345678');
});

test('busca la cuenta por correo', async () => {
  const { bank } = client([identity]);
  assert.deepEqual(await bank.getIdentity('ana@banco.test'), { identityId: 'id-1', deviceId: 'dev-1' });
});

test('el registro crea la passkey y la envía con el challenge', async () => {
  const { bank, calls } = client([
    identity,
    {
      method: 'POST',
      path: '/Challenge/OptionsPassKey',
      respond: () => jsonResponse({ success: true, data: { options: creation } }),
    },
    { method: 'POST', path: '/Authentication/RegisterPassKey', respond: () => jsonResponse({ success: true, data: {} }) },
  ], { credentials: { create: async () => credential } });

  const registered = await bank.register({ email: 'ana@banco.test', type: 'SECURITY_KEY' });
  assert.equal(registered.identityId, 'id-1');
  assert.equal(calls[1].body.origin, 'https://localhost:3443');
  assert.equal(calls[2].body.challenge, 'AQ');
  assert.equal(calls[2].body.credential.response.attestationObject, 'atto');
});

test('el login valida la firma sin userToken', async () => {
  const { bank, calls } = client([
    identity,
    {
      method: 'POST',
      path: '/Challenge/OptionsPassKeyLogin',
      respond: () => jsonResponse({
        success: true,
        data: {
          options: {
            challenge: 'AQ',
            rpid: 'localhost',
            timeout: 120000,
            userVerification: 'required',
            allowCredentials: [{ type: 'public-key', id: 'AQ' }],
          },
        },
      }),
    },
    { method: 'POST', path: '/Authentication/ValidatePassKey', respond: () => jsonResponse({ success: true, data: {} }) },
  ], { credentials: { get: async () => credential } });

  const logged = await bank.login({ email: 'ana@banco.test' });
  assert.equal(logged.identityId, 'id-1');
  assert.equal(calls[2].body.credential.response.signature, 'sig');
  assert.equal(calls.some((call) => call.url.includes('token')), false);
});

test('el QR abre el socket y entra cuando el celular lo lee', async () => {
  const { bank } = client([
    identity,
    {
      method: 'POST',
      path: '/DeviceLink/LinkQr',
      respond: () => jsonResponse({
        success: true,
        data: { sessionId: 'sesion-1', qrImage: 'data:image/png;base64,aaa', expiresIn: 120, expiresAt: 10 },
      }),
    },
  ], { WebSocket: FakeSocket });

  const events = [];
  const session = await bank.loginWithDevice({
    email: 'ana@banco.test',
    channel: 'QR',
    onEvent: (event) => events.push(event.type),
  });
  const socketUrl = new URL(FakeSocket.last.url);
  assert.equal(socketUrl.searchParams.get('sessionId'), 'sesion-1');
  assert.equal(socketUrl.searchParams.get('identityId'), 'id-1');
  assert.equal(session.qr.startsWith('data:image/png'), true);
  FakeSocket.last.emit({ type: 'status', status: 'LISTENING', sessionId: 'sesion-1' });
  FakeSocket.last.emit({
    type: 'status',
    status: 'LINKED',
    device: { deviceId: 'dev', modelo: 'Pixel', marca: 'Google', os: 'Android' },
  });
  assert.deepEqual(events, ['LISTENING', 'LINKED']);
  assert.equal((await session.finished).type, 'LINKED');
});

test('el push no existe en este servicio', async () => {
  const { bank } = client([identity]);
  await assert.rejects(
    bank.loginWithDevice({ email: 'ana@banco.test', channel: 'PUSH' }),
    (error) => error instanceof Fido2BankError && error.code === 'NN-METHOD',
  );
});

test('lista y quita la passkey', async () => {
  const { bank, calls } = client([
    identity,
    {
      method: 'GET',
      path: '/Authentication/GetCredentials/id-1',
      respond: () => jsonResponse({
        success: true,
        data: { credentials: [{ fidoCredentialId: 'c1', dateCreate: '2026-10-28 17:35:17' }] },
      }),
    },
    { method: 'POST', path: '/Authentication/DeleteCredential', respond: () => jsonResponse({ success: true, data: {} }) },
  ]);

  const methods = await bank.listMethods({ email: 'ana@banco.test' });
  assert.equal(methods[0].id, 'c1');
  await bank.removeMethod({ email: 'ana@banco.test', id: 'c1' });
  assert.equal(calls.at(-1).body.fidoCredentialId, 'c1');
});

test('reutiliza la cuenta ya buscada sin volver a pedir el correo', async () => {
  const { bank, calls } = client([
    {
      method: 'GET',
      path: '/Authentication/GetCredentials/id-1',
      respond: () => jsonResponse({ success: true, data: { credentials: [] } }),
    },
  ]);
  assert.deepEqual(await bank.listMethods({ identityId: 'id-1' }), []);
  assert.equal(calls.length, 1);
});

test('un error del API conserva el mensaje', async () => {
  const { bank } = client([
    {
      method: 'GET',
      path: '/UserRegistration/GetIdentityIdByEmail/ana@banco.test',
      respond: () => jsonResponse({ success: false, message: 'Usuario no encontrado.' }, 500),
    },
  ]);
  await assert.rejects(bank.getIdentity('ana@banco.test'), (error) => {
    assert.equal(error.message, 'Usuario no encontrado.');
    return true;
  });
});

test('lee el challenge en base64 normal, con + / y =', () => {
  globalThis.PublicKeyCredential = {
    parseCreationOptionsFromJSON() {
      throw new Error('el navegador no acepta este base64');
    },
    parseRequestOptionsFromJSON() {
      throw new Error('el navegador no acepta este base64');
    },
  };
  try {
    const created = creationOptions({
      challenge: 'YQ+b/Q==',
      rp: { id: 'localhost', name: 'Nok' },
      user: { id: 'YQ==', name: 'ana@banco.test', displayName: 'Ana' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
    });
    const requested = requestOptions({
      challenge: 'YQ+b/Q==',
      rpId: 'localhost',
      allowCredentials: [{ type: 'public-key', id: 'YQ/b+Q==' }],
    });
    assert.ok(created.challenge instanceof ArrayBuffer);
    assert.ok(created.challenge.byteLength > 0);
    assert.ok(requested.allowCredentials[0].id instanceof ArrayBuffer);
  } finally {
    delete globalThis.PublicKeyCredential;
  }
});

test('el paquete para CDN publica la clase Fido2Bank', () => {
  const code = fs.readFileSync(new URL('../dist/fido2bank.js', import.meta.url), 'utf8');
  const sandbox = { console };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  assert.equal(typeof sandbox.Fido2Bank, 'function');
  assert.throws(() => new sandbox.Fido2Bank({}), (error) => error instanceof sandbox.Fido2BankError);
});

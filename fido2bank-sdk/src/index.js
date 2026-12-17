import {
  creationOptions,
  loginCredential,
  registerCredential,
  requestOptions,
} from './webauthn.js';

const SUCCESS = new Set(['LINKED', 'APPROVED']);
const FAILURE = new Set(['REJECTED', 'EXPIRED', 'CANCELED']);
const CLOSE_MESSAGES = {
  4404: 'No encontramos esta sesión del código QR.',
  4409: 'Este código QR ya no está pendiente.',
  4410: 'Este código QR ya venció.',
  4001: 'Se abrió otra conexión para este código QR.',
  1001: 'Se interrumpió la conexión. Genera un nuevo código QR.',
};

export class Fido2BankError extends Error {
  constructor(code, message, status) {
    super(message);
    this.name = 'Fido2BankError';
    this.code = code;
    this.status = status;
  }
}

function required(value, message) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) {
    throw new Fido2BankError('NN-VALIDATION', message);
  }
  return text;
}

function joinUrl(base, path) {
  const url = new URL(base);
  const prefix = url.pathname.replace(/\/$/, '');
  url.pathname = `${prefix}${path.startsWith('/') ? path : `/${path}`}`;
  url.search = '';
  url.hash = '';
  return url;
}

function defaultEventsUrl(apiUrl) {
  const url = new URL(apiUrl);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.port = '8016';
  url.pathname = '/ws/device-link';
  url.search = '';
  url.hash = '';
  return url.toString();
}

function browserOrigin() {
  const origin = globalThis.location?.origin;
  return origin && origin !== 'null' ? origin : '';
}

function browserError(error) {
  if (error instanceof Fido2BankError) {
    return error;
  }
  if (error?.name === 'NotAllowedError' || error?.name === 'AbortError') {
    return new Fido2BankError('NN-CANCELED', 'La operación se canceló.');
  }
  if (error?.name === 'InvalidStateError') {
    return new Fido2BankError('NN-DUPLICATE', 'Esa passkey o llave ya está registrada.');
  }
  if (error?.name === 'NotSupportedError') {
    return new Fido2BankError('NN-NOT-SUPPORTED', 'Este navegador no permite esta opción.');
  }
  if (error?.name === 'SecurityError') {
    return new Fido2BankError('NN-FIDO', 'No se pudo usar la credencial en este sitio.');
  }
  return new Fido2BankError('NN-FIDO', 'No se pudo validar tu llave.');
}

function creationPayload(options, type) {
  const payload = {
    challenge: options.challenge,
    rp: options.rp,
    user: options.user,
    pubKeyCredParams: options.pubKeyCredParams,
    timeout: options.timeout,
    authenticatorSelection: { ...options.authenticatorSelection },
  };
  if (options.excludeCredentials) {
    payload.excludeCredentials = options.excludeCredentials;
  }
  if (type === 'SECURITY_KEY') {
    payload.authenticatorSelection.authenticatorAttachment = 'cross-platform';
  }
  return payload;
}

function requestPayload(options) {
  return {
    challenge: options.challenge,
    rpId: options.rpid || options.rpId,
    timeout: options.timeout,
    userVerification: options.userVerification,
    allowCredentials: options.allowCredentials,
  };
}

function normalizeEvent(message) {
  if (message?.type === 'status' && typeof message.status === 'string') {
    return { ...message, type: message.status };
  }
  return message;
}

export class Fido2Bank {
  constructor({ apiUrl, eventsUrl, origin, fetch: fetchImpl, WebSocket: Socket, credentials } = {}) {
    this.apiUrl = required(apiUrl, 'Falta la URL del API.');
    this.eventsUrl = eventsUrl?.trim() || defaultEventsUrl(this.apiUrl);
    this.origin = origin?.trim() || browserOrigin();
    this.fetch = fetchImpl ?? globalThis.fetch.bind(globalThis);
    this.Socket = Socket ?? globalThis.WebSocket;
    this.credentials = credentials ?? globalThis.navigator?.credentials;
  }

  async createIdentity({ browserName, browserVersion, os } = {}) {
    const payload = await this.request('POST', '/UserRegistration/CreateIndentityWeb', {
      json: {
        browserName: required(browserName, 'Falta el navegador.'),
        browserVersion: required(browserVersion, 'Falta la versión del navegador.'),
        os: required(os, 'Falta el sistema operativo.'),
      },
    });
    const identityId = payload.data?.identityId;
    const deviceId = payload.data?.deviceId;
    if (typeof identityId !== 'string' || !identityId.trim() || typeof deviceId !== 'string' || !deviceId.trim()) {
      throw new Fido2BankError('NN-INTERNAL', 'El servicio no entregó la identidad.');
    }
    return { identityId: identityId.trim(), deviceId: deviceId.trim() };
  }

  async createUser({ identityId, deviceId, fullName, email, phoneNumber, password } = {}) {
    const phone = typeof phoneNumber === 'string' ? phoneNumber.trim() : '';
    const account = {
      identityId: required(identityId, 'Falta la identidad.'),
      deviceId: required(deviceId, 'Falta el dispositivo.'),
      fullName: required(fullName, 'Falta el nombre.'),
      email: required(email, 'Falta el correo.'),
      password: required(password, 'Falta la contraseña.'),
      ...(phone ? { phoneNumber: phone } : {}),
    };
    await this.request('POST', '/UserRegistration/RegisterWeb', { json: account });
    return {
      identityId: account.identityId,
      deviceId: account.deviceId,
      email: account.email,
    };
  }

  async getIdentity(email) {
    const clean = required(email, 'Falta el correo.');
    const payload = await this.request(
      'GET',
      `/UserRegistration/GetIdentityIdByEmail/${encodeURIComponent(clean)}`,
    );
    const identity = payload.data?.identityId;
    const identityId = typeof identity === 'string' ? identity : identity?.identityId;
    if (typeof identityId !== 'string' || !identityId.trim()) {
      throw new Fido2BankError('NN-FIDO', payload.message || 'No encontramos una cuenta con ese correo.');
    }
    return {
      identityId: identityId.trim(),
      deviceId: typeof identity?.deviceId === 'string' ? identity.deviceId : identityId.trim(),
    };
  }

  async register({ email, displayName, type = 'PASSKEY', identityId } = {}) {
    const clean = required(email, 'Falta el correo.');
    const id = await this.knownIdentity(email, identityId);
    const started = await this.request('POST', '/Challenge/OptionsPassKey', {
      json: {
        identityId: id,
        email: clean,
        displayName: displayName?.trim() || clean,
        origin: this.origin,
      },
    });
    const options = started.data?.options;
    const credential = await this.ceremony('create', creationPayload(options, type));
    await this.request('POST', '/Authentication/RegisterPassKey', {
      json: {
        identityId: id,
        challenge: options.challenge,
        credential: registerCredential(credential),
      },
    });
    return { identityId: id, challenge: options.challenge };
  }

  async login({ email, identityId } = {}) {
    const clean = required(email, 'Falta el correo.');
    const id = await this.knownIdentity(email, identityId);
    const started = await this.request('POST', '/Challenge/OptionsPassKeyLogin', {
      json: { identityId: id, email: clean, origin: this.origin },
    });
    const options = started.data?.options;
    const credential = await this.ceremony('get', requestPayload(options));
    await this.request('POST', '/Authentication/ValidatePassKey', {
      json: {
        identityId: id,
        challenge: options.challenge,
        credential: loginCredential(credential),
      },
    });
    return { identityId: id, challenge: options.challenge };
  }

  async loginWithDevice({ email, identityId, channel = 'QR', onEvent } = {}) {
    if (channel === 'PUSH') {
      throw new Fido2BankError('NN-METHOD', 'Este servicio no envía notificaciones. Usa el código QR.');
    }
    if (channel !== 'QR') {
      throw new Fido2BankError('NN-VALIDATION', 'El canal debe ser QR.');
    }
    return this.openQr(email, identityId, 'auth', onEvent);
  }

  async linkDevice({ email, identityId, onEvent } = {}) {
    return this.openQr(email, identityId, 'link', onEvent);
  }

  async listMethods({ email, identityId } = {}) {
    const id = await this.knownIdentity(email, identityId);
    const payload = await this.request(
      'GET',
      `/Authentication/GetCredentials/${encodeURIComponent(id)}`,
    );
    const credentials = payload.data?.credentials;
    if (!Array.isArray(credentials)) {
      return [];
    }
    return credentials.flatMap((item) => {
      if (!item?.fidoCredentialId) {
        return [];
      }
      return [{
        id: item.fidoCredentialId,
        method: 'PASSKEY',
        name: 'Passkey',
        createdAt: item.dateCreate ?? '',
      }];
    });
  }

  async removeMethod({ email, identityId, id } = {}) {
    const accountId = await this.knownIdentity(email, identityId);
    const credentialId = required(id, 'Falta el método.');
    await this.request('POST', '/Authentication/DeleteCredential', {
      json: { identityId: accountId, fidoCredentialId: credentialId },
    });
    return { identityId: accountId, id: credentialId };
  }

  async deleteUser() {
    throw new Fido2BankError('NN-METHOD', 'Este servicio no da de baja al usuario.');
  }

  async knownIdentity(email, identityId) {
    if (typeof identityId === 'string' && identityId.trim()) {
      return identityId.trim();
    }
    return (await this.getIdentity(email)).identityId;
  }

  async openQr(email, identityId, kind, onEvent) {
    const id = await this.knownIdentity(email, identityId);
    const started = await this.request('POST', '/DeviceLink/LinkQr', {
      json: { identityId: id },
    });
    const data = started.data ?? {};
    if (!data.sessionId || !data.qrImage) {
      throw new Fido2BankError('NN-INTERNAL', 'El servicio no entregó el código QR.');
    }
    return this.openSession({
      kind,
      id: data.sessionId,
      identityId: id,
      qr: data.qrImage,
      expiresAt: data.expiresAt,
      expiresIn: data.expiresIn,
      onEvent,
    });
  }

  async ceremony(kind, options) {
    if (!this.credentials || !options?.challenge) {
      throw new Fido2BankError('NN-NOT-SUPPORTED', 'Este navegador no permite esta opción.');
    }
    try {
      const credential = kind === 'create'
        ? await this.credentials.create({ publicKey: creationOptions(options) })
        : await this.credentials.get({ publicKey: requestOptions(options) });
      if (!credential) {
        throw new Fido2BankError('NN-CANCELED', 'La operación se canceló.');
      }
      return credential;
    } catch (error) {
      throw browserError(error);
    }
  }

  openSession(details) {
    if (!this.Socket) {
      throw new Fido2BankError('NN-NOT-SUPPORTED', 'Este navegador no puede escuchar la solicitud.');
    }

    const url = new URL(this.eventsUrl);
    url.searchParams.set('sessionId', details.id);
    url.searchParams.set('identityId', details.identityId);

    let socket;
    let settled = false;
    let resolveFinished;
    let rejectFinished;
    const finished = new Promise((resolve, reject) => {
      resolveFinished = resolve;
      rejectFinished = reject;
    });

    const stop = (fn) => {
      if (settled) {
        return false;
      }
      settled = true;
      try {
        socket?.close();
      } catch {
        /* El cierre del socket no cambia el resultado. */
      }
      fn();
      return true;
    };

    const deliver = (message) => {
      details.onEvent?.(message);
      if (SUCCESS.has(message.type)) {
        stop(() => resolveFinished(message));
      } else if (FAILURE.has(message.type)) {
        stop(() => rejectFinished(new Fido2BankError(
          message.type === 'EXPIRED' ? 'NN-EXPIRED' : 'NN-CANCELED',
          message.type === 'EXPIRED' ? 'El código venció.' : 'La operación se canceló.',
        )));
      }
    };

    socket = new this.Socket(url.toString());
    socket.onmessage = (event) => {
      const raw = event.data;
      const parse = (text) => {
        try {
          deliver(normalizeEvent(JSON.parse(text)));
        } catch {
          /* Un mensaje ilegible no cierra la espera. */
        }
      };
      if (typeof raw === 'string') {
        parse(raw);
        return;
      }
      if (typeof raw?.text === 'function') {
        raw.text().then(parse).catch(() => {});
      }
    };
    socket.onclose = (event) => {
      if (settled || event.code === 1000 || event.code === 1005) {
        return;
      }
      stop(() => rejectFinished(new Fido2BankError(
        'NN-EXPIRED',
        CLOSE_MESSAGES[event.code] ?? 'No se pudo escuchar el código QR.',
        event.code,
      )));
    };

    return {
      kind: details.kind,
      id: details.id,
      identityId: details.identityId,
      qr: details.qr,
      matchNumber: null,
      expiresAt: details.expiresAt,
      expiresIn: details.expiresIn,
      finished,
      cancel: async () => {
        stop(() => rejectFinished(new Fido2BankError('NN-CANCELED', 'La operación se canceló.')));
      },
    };
  }

  async request(method, path, { json } = {}) {
    const headers = { Accept: 'application/json' };
    if (json !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    return this.read(await this.send(joinUrl(this.apiUrl, path).toString(), {
      method,
      headers,
      body: json === undefined ? undefined : JSON.stringify(json),
    }));
  }

  async send(url, init) {
    try {
      return await this.fetch(url, init);
    } catch (error) {
      if (error instanceof Fido2BankError) {
        throw error;
      }
      throw new Fido2BankError('NN-CLIENT', 'No se pudo conectar con el servicio.');
    }
  }

  async read(response) {
    const text = await response.text();
    let data = {};
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        throw new Fido2BankError(
          'NN-INTERNAL',
          text.trim() || 'El servicio respondió de forma inesperada.',
          response.status,
        );
      }
    }
    if (typeof data === 'string') {
      throw new Fido2BankError('NN-FIDO', data, response.status);
    }
    if (data.success === false || (!response.ok && data.success !== true)) {
      throw new Fido2BankError(
        data.code || 'NN-FIDO',
        data.message || 'No se pudo completar la operación.',
        response.status,
      );
    }
    return data;
  }
}

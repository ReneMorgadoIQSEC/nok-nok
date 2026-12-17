var Fido2BankBundle = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/index.js
  var index_exports = {};
  __export(index_exports, {
    Fido2Bank: () => Fido2Bank,
    Fido2BankError: () => Fido2BankError
  });

  // src/webauthn.js
  function padBase64(value) {
    return value + "===".slice((value.length + 3) % 4);
  }
  function base64UrlToBuffer(value) {
    const normalized = padBase64(value.replace(/-/g, "+").replace(/_/g, "/"));
    const binary = atob(normalized);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes.buffer;
  }
  function bufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = "";
    const chunkSize = 32768;
    for (let index = 0; index < bytes.length; index += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
    }
    return btoa(binary);
  }
  function mapCredentials(list) {
    return (list ?? []).map((credential) => ({
      ...credential,
      id: base64UrlToBuffer(credential.id)
    }));
  }
  function creationOptions(options) {
    return {
      ...options,
      challenge: base64UrlToBuffer(options.challenge),
      user: { ...options.user, id: base64UrlToBuffer(options.user.id) },
      excludeCredentials: mapCredentials(options.excludeCredentials)
    };
  }
  function requestOptions(options) {
    return {
      ...options,
      challenge: base64UrlToBuffer(options.challenge),
      allowCredentials: mapCredentials(options.allowCredentials)
    };
  }
  function encodedId(credential) {
    if (credential.rawId) {
      return bufferToBase64(credential.rawId);
    }
    return credential.id;
  }
  function registerCredential(credential) {
    const response = credential.response;
    if (response?.attestationObject) {
      const id = encodedId(credential);
      return {
        id,
        rawId: id,
        type: credential.type || "public-key",
        response: {
          attestationObject: bufferToBase64(response.attestationObject),
          clientDataJSON: bufferToBase64(response.clientDataJSON)
        }
      };
    }
    const json = credential.toJSON();
    return {
      id: json.rawId || json.id,
      rawId: json.rawId || json.id,
      type: json.type,
      response: {
        attestationObject: json.response.attestationObject,
        clientDataJSON: json.response.clientDataJSON
      }
    };
  }
  function loginCredential(credential) {
    const response = credential.response;
    if (response?.signature) {
      const id = encodedId(credential);
      return {
        id,
        rawId: id,
        type: credential.type || "public-key",
        response: {
          authenticatorData: bufferToBase64(response.authenticatorData),
          clientDataJSON: bufferToBase64(response.clientDataJSON),
          signature: bufferToBase64(response.signature)
        }
      };
    }
    const json = credential.toJSON();
    return {
      id: json.rawId || json.id,
      rawId: json.rawId || json.id,
      type: json.type,
      response: {
        authenticatorData: json.response.authenticatorData,
        clientDataJSON: json.response.clientDataJSON,
        signature: json.response.signature
      }
    };
  }

  // src/index.js
  var SUCCESS = /* @__PURE__ */ new Set(["LINKED", "APPROVED"]);
  var FAILURE = /* @__PURE__ */ new Set(["REJECTED", "EXPIRED", "CANCELED"]);
  var CLOSE_MESSAGES = {
    4404: "No encontramos esta sesi\xF3n del c\xF3digo QR.",
    4409: "Este c\xF3digo QR ya no est\xE1 pendiente.",
    4410: "Este c\xF3digo QR ya venci\xF3.",
    4001: "Se abri\xF3 otra conexi\xF3n para este c\xF3digo QR.",
    1001: "Se interrumpi\xF3 la conexi\xF3n. Genera un nuevo c\xF3digo QR."
  };
  var Fido2BankError = class extends Error {
    constructor(code, message, status) {
      super(message);
      this.name = "Fido2BankError";
      this.code = code;
      this.status = status;
    }
  };
  function required(value, message) {
    const text = typeof value === "string" ? value.trim() : "";
    if (!text) {
      throw new Fido2BankError("NN-VALIDATION", message);
    }
    return text;
  }
  function joinUrl(base, path) {
    const url = new URL(base);
    const prefix = url.pathname.replace(/\/$/, "");
    url.pathname = `${prefix}${path.startsWith("/") ? path : `/${path}`}`;
    url.search = "";
    url.hash = "";
    return url;
  }
  function defaultEventsUrl(apiUrl) {
    const url = new URL(apiUrl);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    url.port = "8016";
    url.pathname = "/ws/device-link";
    url.search = "";
    url.hash = "";
    return url.toString();
  }
  function browserOrigin() {
    const origin = globalThis.location?.origin;
    return origin && origin !== "null" ? origin : "";
  }
  function browserError(error) {
    if (error instanceof Fido2BankError) {
      return error;
    }
    if (error?.name === "NotAllowedError" || error?.name === "AbortError") {
      return new Fido2BankError("NN-CANCELED", "La operaci\xF3n se cancel\xF3.");
    }
    if (error?.name === "InvalidStateError") {
      return new Fido2BankError("NN-DUPLICATE", "Esa passkey o llave ya est\xE1 registrada.");
    }
    if (error?.name === "NotSupportedError") {
      return new Fido2BankError("NN-NOT-SUPPORTED", "Este navegador no permite esta opci\xF3n.");
    }
    if (error?.name === "SecurityError") {
      return new Fido2BankError("NN-FIDO", "No se pudo usar la credencial en este sitio.");
    }
    return new Fido2BankError("NN-FIDO", "No se pudo validar tu llave.");
  }
  function creationPayload(options, type) {
    const payload = {
      challenge: options.challenge,
      rp: options.rp,
      user: options.user,
      pubKeyCredParams: options.pubKeyCredParams,
      timeout: options.timeout,
      authenticatorSelection: { ...options.authenticatorSelection }
    };
    if (options.excludeCredentials) {
      payload.excludeCredentials = options.excludeCredentials;
    }
    if (type === "SECURITY_KEY") {
      payload.authenticatorSelection.authenticatorAttachment = "cross-platform";
    }
    return payload;
  }
  function requestPayload(options) {
    return {
      challenge: options.challenge,
      rpId: options.rpid || options.rpId,
      timeout: options.timeout,
      userVerification: options.userVerification,
      allowCredentials: options.allowCredentials
    };
  }
  function normalizeEvent(message) {
    if (message?.type === "status" && typeof message.status === "string") {
      return { ...message, type: message.status };
    }
    return message;
  }
  var Fido2Bank = class {
    constructor({ apiUrl, eventsUrl, origin, fetch: fetchImpl, WebSocket: Socket, credentials } = {}) {
      this.apiUrl = required(apiUrl, "Falta la URL del API.");
      this.eventsUrl = eventsUrl?.trim() || defaultEventsUrl(this.apiUrl);
      this.origin = origin?.trim() || browserOrigin();
      this.fetch = fetchImpl ?? globalThis.fetch.bind(globalThis);
      this.Socket = Socket ?? globalThis.WebSocket;
      this.credentials = credentials ?? globalThis.navigator?.credentials;
    }
    async createIdentity({ browserName, browserVersion, os } = {}) {
      const payload = await this.request("POST", "/UserRegistration/CreateIndentityWeb", {
        json: {
          browserName: required(browserName, "Falta el navegador."),
          browserVersion: required(browserVersion, "Falta la versi\xF3n del navegador."),
          os: required(os, "Falta el sistema operativo.")
        }
      });
      const identityId = payload.data?.identityId;
      const deviceId = payload.data?.deviceId;
      if (typeof identityId !== "string" || !identityId.trim() || typeof deviceId !== "string" || !deviceId.trim()) {
        throw new Fido2BankError("NN-INTERNAL", "El servicio no entreg\xF3 la identidad.");
      }
      return { identityId: identityId.trim(), deviceId: deviceId.trim() };
    }
    async createUser({ identityId, deviceId, fullName, email, phoneNumber, password } = {}) {
      const phone = typeof phoneNumber === "string" ? phoneNumber.trim() : "";
      const account = {
        identityId: required(identityId, "Falta la identidad."),
        deviceId: required(deviceId, "Falta el dispositivo."),
        fullName: required(fullName, "Falta el nombre."),
        email: required(email, "Falta el correo."),
        password: required(password, "Falta la contrase\xF1a."),
        ...phone ? { phoneNumber: phone } : {}
      };
      await this.request("POST", "/UserRegistration/RegisterWeb", { json: account });
      return {
        identityId: account.identityId,
        deviceId: account.deviceId,
        email: account.email
      };
    }
    async getIdentity(email) {
      const clean = required(email, "Falta el correo.");
      const payload = await this.request(
        "GET",
        `/UserRegistration/GetIdentityIdByEmail/${encodeURIComponent(clean)}`
      );
      const identity = payload.data?.identityId;
      const identityId = typeof identity === "string" ? identity : identity?.identityId;
      if (typeof identityId !== "string" || !identityId.trim()) {
        throw new Fido2BankError("NN-FIDO", payload.message || "No encontramos una cuenta con ese correo.");
      }
      return {
        identityId: identityId.trim(),
        deviceId: typeof identity?.deviceId === "string" ? identity.deviceId : identityId.trim()
      };
    }
    async register({ email, displayName, type = "PASSKEY", identityId } = {}) {
      const clean = required(email, "Falta el correo.");
      const id = await this.knownIdentity(email, identityId);
      const started = await this.request("POST", "/Challenge/OptionsPassKey", {
        json: {
          identityId: id,
          email: clean,
          displayName: displayName?.trim() || clean,
          origin: this.origin
        }
      });
      const options = started.data?.options;
      const credential = await this.ceremony("create", creationPayload(options, type));
      await this.request("POST", "/Authentication/RegisterPassKey", {
        json: {
          identityId: id,
          challenge: options.challenge,
          credential: registerCredential(credential)
        }
      });
      return { identityId: id, challenge: options.challenge };
    }
    async login({ email, identityId } = {}) {
      const clean = required(email, "Falta el correo.");
      const id = await this.knownIdentity(email, identityId);
      const started = await this.request("POST", "/Challenge/OptionsPassKeyLogin", {
        json: { identityId: id, email: clean, origin: this.origin }
      });
      const options = started.data?.options;
      const credential = await this.ceremony("get", requestPayload(options));
      await this.request("POST", "/Authentication/ValidatePassKey", {
        json: {
          identityId: id,
          challenge: options.challenge,
          credential: loginCredential(credential)
        }
      });
      return { identityId: id, challenge: options.challenge };
    }
    async loginWithDevice({ email, identityId, channel = "QR", onEvent } = {}) {
      if (channel === "PUSH") {
        throw new Fido2BankError("NN-METHOD", "Este servicio no env\xEDa notificaciones. Usa el c\xF3digo QR.");
      }
      if (channel !== "QR") {
        throw new Fido2BankError("NN-VALIDATION", "El canal debe ser QR.");
      }
      return this.openQr(email, identityId, "auth", onEvent);
    }
    async linkDevice({ email, identityId, onEvent } = {}) {
      return this.openQr(email, identityId, "link", onEvent);
    }
    async listMethods({ email, identityId } = {}) {
      const id = await this.knownIdentity(email, identityId);
      const payload = await this.request(
        "GET",
        `/Authentication/GetCredentials/${encodeURIComponent(id)}`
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
          method: "PASSKEY",
          name: "Passkey",
          createdAt: item.dateCreate ?? ""
        }];
      });
    }
    async removeMethod({ email, identityId, id } = {}) {
      const accountId = await this.knownIdentity(email, identityId);
      const credentialId = required(id, "Falta el m\xE9todo.");
      await this.request("POST", "/Authentication/DeleteCredential", {
        json: { identityId: accountId, fidoCredentialId: credentialId }
      });
      return { identityId: accountId, id: credentialId };
    }
    async deleteUser() {
      throw new Fido2BankError("NN-METHOD", "Este servicio no da de baja al usuario.");
    }
    async knownIdentity(email, identityId) {
      if (typeof identityId === "string" && identityId.trim()) {
        return identityId.trim();
      }
      return (await this.getIdentity(email)).identityId;
    }
    async openQr(email, identityId, kind, onEvent) {
      const id = await this.knownIdentity(email, identityId);
      const started = await this.request("POST", "/DeviceLink/LinkQr", {
        json: { identityId: id }
      });
      const data = started.data ?? {};
      if (!data.sessionId || !data.qrImage) {
        throw new Fido2BankError("NN-INTERNAL", "El servicio no entreg\xF3 el c\xF3digo QR.");
      }
      return this.openSession({
        kind,
        id: data.sessionId,
        identityId: id,
        qr: data.qrImage,
        expiresAt: data.expiresAt,
        expiresIn: data.expiresIn,
        onEvent
      });
    }
    async ceremony(kind, options) {
      if (!this.credentials || !options?.challenge) {
        throw new Fido2BankError("NN-NOT-SUPPORTED", "Este navegador no permite esta opci\xF3n.");
      }
      try {
        const credential = kind === "create" ? await this.credentials.create({ publicKey: creationOptions(options) }) : await this.credentials.get({ publicKey: requestOptions(options) });
        if (!credential) {
          throw new Fido2BankError("NN-CANCELED", "La operaci\xF3n se cancel\xF3.");
        }
        return credential;
      } catch (error) {
        throw browserError(error);
      }
    }
    openSession(details) {
      if (!this.Socket) {
        throw new Fido2BankError("NN-NOT-SUPPORTED", "Este navegador no puede escuchar la solicitud.");
      }
      const url = new URL(this.eventsUrl);
      url.searchParams.set("sessionId", details.id);
      url.searchParams.set("identityId", details.identityId);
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
            message.type === "EXPIRED" ? "NN-EXPIRED" : "NN-CANCELED",
            message.type === "EXPIRED" ? "El c\xF3digo venci\xF3." : "La operaci\xF3n se cancel\xF3."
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
          }
        };
        if (typeof raw === "string") {
          parse(raw);
          return;
        }
        if (typeof raw?.text === "function") {
          raw.text().then(parse).catch(() => {
          });
        }
      };
      socket.onclose = (event) => {
        if (settled || event.code === 1e3 || event.code === 1005) {
          return;
        }
        stop(() => rejectFinished(new Fido2BankError(
          "NN-EXPIRED",
          CLOSE_MESSAGES[event.code] ?? "No se pudo escuchar el c\xF3digo QR.",
          event.code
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
          stop(() => rejectFinished(new Fido2BankError("NN-CANCELED", "La operaci\xF3n se cancel\xF3.")));
        }
      };
    }
    async request(method, path, { json } = {}) {
      const headers = { Accept: "application/json" };
      if (json !== void 0) {
        headers["Content-Type"] = "application/json";
      }
      return this.read(await this.send(joinUrl(this.apiUrl, path).toString(), {
        method,
        headers,
        body: json === void 0 ? void 0 : JSON.stringify(json)
      }));
    }
    async send(url, init) {
      try {
        return await this.fetch(url, init);
      } catch (error) {
        if (error instanceof Fido2BankError) {
          throw error;
        }
        throw new Fido2BankError("NN-CLIENT", "No se pudo conectar con el servicio.");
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
            "NN-INTERNAL",
            text.trim() || "El servicio respondi\xF3 de forma inesperada.",
            response.status
          );
        }
      }
      if (typeof data === "string") {
        throw new Fido2BankError("NN-FIDO", data, response.status);
      }
      if (data.success === false || !response.ok && data.success !== true) {
        throw new Fido2BankError(
          data.code || "NN-FIDO",
          data.message || "No se pudo completar la operaci\xF3n.",
          response.status
        );
      }
      return data;
    }
  };
  return __toCommonJS(index_exports);
})();
globalThis.Fido2Bank=Fido2BankBundle.Fido2Bank;globalThis.Fido2BankError=Fido2BankBundle.Fido2BankError;

function padBase64(value) {
  return value + '==='.slice((value.length + 3) % 4);
}

export function base64UrlToBuffer(value) {
  const normalized = padBase64(value.replace(/-/g, '+').replace(/_/g, '/'));
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes.buffer;
}

export function bufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }
  return btoa(binary);
}

export function bufferToBase64Url(buffer) {
  return bufferToBase64(buffer).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function mapCredentials(list) {
  return (list ?? []).map((credential) => ({
    ...credential,
    id: base64UrlToBuffer(credential.id),
  }));
}

export function creationOptions(options) {
  return {
    ...options,
    challenge: base64UrlToBuffer(options.challenge),
    user: { ...options.user, id: base64UrlToBuffer(options.user.id) },
    excludeCredentials: mapCredentials(options.excludeCredentials),
  };
}

export function requestOptions(options) {
  return {
    ...options,
    challenge: base64UrlToBuffer(options.challenge),
    allowCredentials: mapCredentials(options.allowCredentials),
  };
}

function encodedId(credential) {
  if (credential.rawId) {
    return bufferToBase64(credential.rawId);
  }
  return credential.id;
}

export function registerCredential(credential) {
  const response = credential.response;
  if (response?.attestationObject) {
    const id = encodedId(credential);
    return {
      id,
      rawId: id,
      type: credential.type || 'public-key',
      response: {
        attestationObject: bufferToBase64(response.attestationObject),
        clientDataJSON: bufferToBase64(response.clientDataJSON),
      },
    };
  }
  const json = credential.toJSON();
  return {
    id: json.rawId || json.id,
    rawId: json.rawId || json.id,
    type: json.type,
    response: {
      attestationObject: json.response.attestationObject,
      clientDataJSON: json.response.clientDataJSON,
    },
  };
}

export function loginCredential(credential) {
  const response = credential.response;
  if (response?.signature) {
    const id = encodedId(credential);
    return {
      id,
      rawId: id,
      type: credential.type || 'public-key',
      response: {
        authenticatorData: bufferToBase64(response.authenticatorData),
        clientDataJSON: bufferToBase64(response.clientDataJSON),
        signature: bufferToBase64(response.signature),
      },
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
      signature: json.response.signature,
    },
  };
}

export function credentialJson(credential) {
  if (typeof credential.toJSON === 'function') {
    return credential.toJSON();
  }
  const response = credential.response;
  const json = {
    id: credential.id,
    rawId: bufferToBase64Url(credential.rawId),
    type: credential.type,
    authenticatorAttachment: credential.authenticatorAttachment,
    clientExtensionResults: credential.getClientExtensionResults?.() ?? {},
    response: {
      clientDataJSON: bufferToBase64Url(response.clientDataJSON),
    },
  };
  if (response.attestationObject) {
    json.response.attestationObject = bufferToBase64Url(response.attestationObject);
    json.response.transports = response.getTransports?.() ?? [];
  } else {
    json.response.authenticatorData = bufferToBase64Url(response.authenticatorData);
    json.response.signature = bufferToBase64Url(response.signature);
    json.response.userHandle = response.userHandle ? bufferToBase64Url(response.userHandle) : null;
  }
  return json;
}

export function randomNonce() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return bufferToBase64Url(bytes);
}

export interface Fido2BankOptions {
  /** Origen que llama el navegador. En el ejemplo es el proxy local. */
  apiUrl: string;
  /** Socket de enlace. Si se omite, usa el puerto 8016 del mismo host. */
  eventsUrl?: string;
  /** Origen que el API usa para el rpId. En local debe ser https://localhost:3443. */
  origin?: string;
}

export interface Identity {
  identityId: string;
  deviceId: string;
}

export interface DeviceEvent {
  type: string;
  status?: string;
  sessionId?: string;
  expiresAt?: number;
  device?: {
    deviceId: string;
    modelo?: string;
    marca?: string;
    os?: string;
  };
}

export interface CredentialInfo {
  id: string;
  method: 'PASSKEY';
  name: string;
  createdAt?: string;
}

export interface DeviceSession {
  kind: 'auth' | 'link';
  id: string;
  identityId: string;
  qr: string;
  matchNumber: null;
  expiresAt?: number;
  expiresIn?: number;
  finished: Promise<DeviceEvent>;
  cancel(): Promise<void>;
}

export class Fido2BankError extends Error {
  code: string;
  status?: number;
}

export class Fido2Bank {
  constructor(options: Fido2BankOptions);
  createIdentity(input: {
    browserName: string;
    browserVersion: string;
    os: string;
  }): Promise<Identity>;
  createUser(input: {
    identityId: string;
    deviceId: string;
    fullName: string;
    email: string;
    phoneNumber?: string;
    password: string;
  }): Promise<Identity & { email: string }>;
  getIdentity(email: string): Promise<Identity>;
  register(input: {
    email: string;
    identityId?: string;
    displayName?: string;
    type?: 'PASSKEY' | 'SECURITY_KEY';
  }): Promise<{ identityId: string; challenge: string }>;
  login(input: { email: string; identityId?: string }): Promise<{ identityId: string; challenge: string }>;
  loginWithDevice(input: {
    email?: string;
    identityId?: string;
    channel?: 'QR' | 'PUSH';
    onEvent?: (event: DeviceEvent) => void;
  }): Promise<DeviceSession>;
  linkDevice(input: {
    email?: string;
    identityId?: string;
    onEvent?: (event: DeviceEvent) => void;
  }): Promise<DeviceSession>;
  listMethods(input: { email?: string; identityId?: string }): Promise<CredentialInfo[]>;
  removeMethod(input: { email?: string; identityId?: string; id: string }): Promise<{ identityId: string; id: string }>;
  deleteUser(): Promise<never>;
}

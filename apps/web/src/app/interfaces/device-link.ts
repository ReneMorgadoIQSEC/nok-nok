export type DeviceLinkStatus = 'LISTENING' | 'LINKED' | 'EXPIRED' | 'CANCELED';

export interface LinkedDevice {
  deviceId: string;
  modelo: string;
  marca: string;
  os: string;
}

export interface DeviceLinkEvent {
  status: DeviceLinkStatus;
  sessionId: string;
  expiresAt?: number;
  device?: LinkedDevice;
}

const STATUSES = new Set<DeviceLinkStatus>(['LISTENING', 'LINKED', 'EXPIRED', 'CANCELED']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function deviceLinkEventFromMessage(raw: string): DeviceLinkEvent | null {
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!isRecord(payload) || payload['type'] !== 'status' || typeof payload['status'] !== 'string') {
    return null;
  }

  const status = payload['status'] as DeviceLinkStatus;
  if (!STATUSES.has(status)) {
    return null;
  }

  const sessionId = typeof payload['sessionId'] === 'string' ? payload['sessionId'] : '';
  const expiresAt = typeof payload['expiresAt'] === 'number' ? payload['expiresAt'] : undefined;
  const device = status === 'LINKED' ? (readDevice(payload['device']) ?? undefined) : undefined;
  if (status === 'LINKED' && !device) {
    return null;
  }

  return { status, sessionId, expiresAt, device };
}

function readDevice(value: unknown): LinkedDevice | null {
  if (!isRecord(value)) {
    return null;
  }

  const deviceId = value['deviceId'];
  if (typeof deviceId !== 'string' || !deviceId.trim()) {
    return null;
  }

  return {
    deviceId: deviceId.trim(),
    modelo: readText(value['modelo']),
    marca: readText(value['marca']),
    os: readText(value['os']),
  };
}

function readText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

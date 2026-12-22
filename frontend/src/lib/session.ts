import { SessionUser, UserRole } from './types';

export const AUTH_COOKIE_NAME = 'apex_access_token';

interface RawJwtPayload {
  sub?: string;
  userId?: string;
  role?: UserRole;
  email?: string;
  name?: string;
  exp?: number;
}

const VALID_ROLES: ReadonlySet<string> = new Set(['ADMIN', 'AGENT', 'VIEWER']);

export function decodeJwtPayload(token: string): SessionUser | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }

    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      '=',
    );
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const payload = JSON.parse(json) as RawJwtPayload;

    if (
      !payload.exp ||
      payload.exp * 1000 <= Date.now() ||
      !payload.role ||
      !VALID_ROLES.has(payload.role) ||
      !payload.email
    ) {
      return null;
    }

    return {
      userId: payload.userId ?? payload.sub ?? '',
      role: payload.role,
      email: payload.email,
      name: payload.name ?? payload.email,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}

export function canOperateReservations(role: UserRole): boolean {
  return role === 'ADMIN' || role === 'AGENT';
}

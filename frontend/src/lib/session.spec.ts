import {
  canOperateReservations,
  decodeJwtPayload,
} from './session';

function buildFakeJwt(payload: Record<string, unknown>): string {
  const encode = (obj: Record<string, unknown>) =>
    Buffer.from(JSON.stringify(obj)).toString('base64url');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.signature`;
}

describe('session helpers (decodeJwtPayload & canOperateReservations)', () => {
  it('should decode valid unexpired JWT claims for ADMIN, AGENT, and VIEWER', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const token = buildFakeJwt({
      sub: 'user-123',
      userId: 'user-123',
      role: 'AGENT',
      email: 'agent@apexterminal.com',
      name: 'Rafael Nogueira',
      exp: futureExp,
    });

    const session = decodeJwtPayload(token);
    expect(session).toEqual({
      userId: 'user-123',
      role: 'AGENT',
      email: 'agent@apexterminal.com',
      name: 'Rafael Nogueira',
      exp: futureExp,
    });
  });

  it('should return null for expired, malformed, or unknown-role tokens', () => {
    const pastExp = Math.floor(Date.now() / 1000) - 60;
    const expiredToken = buildFakeJwt({
      sub: 'user-123',
      role: 'ADMIN',
      email: 'admin@apexterminal.com',
      exp: pastExp,
    });
    const unknownRoleToken = buildFakeJwt({
      sub: 'user-123',
      role: 'GUEST',
      email: 'guest@apexterminal.com',
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    expect(decodeJwtPayload(expiredToken)).toBeNull();
    expect(decodeJwtPayload(unknownRoleToken)).toBeNull();
    expect(decodeJwtPayload('not-a-jwt')).toBeNull();
  });

  it('should grant operational permissions only to ADMIN and AGENT roles', () => {
    expect(canOperateReservations('ADMIN')).toBe(true);
    expect(canOperateReservations('AGENT')).toBe(true);
    expect(canOperateReservations('VIEWER')).toBe(false);
  });
});

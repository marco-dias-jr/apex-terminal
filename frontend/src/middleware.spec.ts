// @vitest-environment node
import { NextRequest } from 'next/server';
import { AUTH_COOKIE_NAME } from './lib/session';
import { middleware } from './middleware';

function buildToken(expOffsetSeconds: number): string {
  const encode = (obj: Record<string, unknown>) =>
    Buffer.from(JSON.stringify(obj)).toString('base64url');
  return `${encode({ alg: 'HS256' })}.${encode({
    sub: 'agent-1',
    role: 'AGENT',
    email: 'agent@apexterminal.com',
    exp: Math.floor(Date.now() / 1000) + expOffsetSeconds,
  })}.sig`;
}

describe('Next.js Authentication Middleware', () => {
  it('should redirect unauthenticated access to /reservations/* to /login with redirect query param', () => {
    const req = new NextRequest('http://localhost:3000/reservations/new');
    const res = middleware(req);

    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe(
      'http://localhost:3000/login?redirect=%2Freservations%2Fnew',
    );
  });

  it('should clear expired auth cookie and redirect to /login', () => {
    const expiredToken = buildToken(-300);
    const req = new NextRequest('http://localhost:3000/reservations', {
      headers: {
        cookie: `${AUTH_COOKIE_NAME}=${expiredToken}`,
      },
    });

    const res = middleware(req);
    expect(res.status).toBe(307);
    expect(res.headers.get('set-cookie')).toContain(`${AUTH_COOKIE_NAME}=;`);
  });

  it('should allow authenticated requests to /reservations and redirect authenticated /login to /reservations', () => {
    const validToken = buildToken(3600);

    const protectedReq = new NextRequest('http://localhost:3000/reservations', {
      headers: { cookie: `${AUTH_COOKIE_NAME}=${validToken}` },
    });
    const protectedRes = middleware(protectedReq);
    expect(protectedRes.headers.get('location')).toBeNull();

    const loginReq = new NextRequest('http://localhost:3000/login', {
      headers: { cookie: `${AUTH_COOKIE_NAME}=${validToken}` },
    });
    const loginRes = middleware(loginReq);
    expect(loginRes.status).toBe(307);
    expect(loginRes.headers.get('location')).toBe(
      'http://localhost:3000/reservations',
    );
  });
});

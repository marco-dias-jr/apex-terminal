import { NextRequest, NextResponse } from 'next/server';
import { AUTH_COOKIE_NAME, decodeJwtPayload } from './lib/session';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const session = token ? decodeJwtPayload(token) : null;

  if (pathname.startsWith('/reservations')) {
    if (!session) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      const response = NextResponse.redirect(loginUrl);
      if (token) {
        response.cookies.delete(AUTH_COOKIE_NAME);
      }
      return response;
    }
    return NextResponse.next();
  }

  if (pathname === '/login' && session) {
    return NextResponse.redirect(new URL('/reservations', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/reservations/:path*', '/login'],
};

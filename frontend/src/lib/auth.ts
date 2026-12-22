import { cookies } from 'next/headers';
import { cache } from 'react';
import {
  AUTH_COOKIE_NAME,
  canOperateReservations,
  decodeJwtPayload,
} from './session';
import { SessionUser } from './types';

export { AUTH_COOKIE_NAME, canOperateReservations, decodeJwtPayload };

export const getAccessToken = cache(async (): Promise<string | null> => {
  const cookieStore = await cookies();
  return cookieStore.get(AUTH_COOKIE_NAME)?.value ?? null;
});

// React.cache() deduplicates session decoding across layout, page, and nested Server Components per request.
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const token = await getAccessToken();
  if (!token) {
    return null;
  }

  return decodeJwtPayload(token);
});

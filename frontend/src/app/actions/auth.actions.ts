'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getApiBaseUrl, parseApiError } from '@/lib/api';
import { AUTH_COOKIE_NAME } from '@/lib/auth';
import { ApiErrorCode, ERROR_MESSAGES } from '@/lib/error-messages';
import { loginFormSchema } from '@/lib/schemas';

export interface LoginActionResult {
  ok: boolean;
  error?: string;
}

export async function loginAction(input: {
  email: string;
  password: string;
}): Promise<LoginActionResult> {
  const parsed = loginFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Dados de acesso inválidos.',
    };
  }

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed.data),
      cache: 'no-store',
    });
  } catch {
    return {
      ok: false,
      error: ERROR_MESSAGES[ApiErrorCode.AUTH_NETWORK_ERROR],
    };
  }

  if (!response.ok) {
    const apiError = await parseApiError(response);
    return { ok: false, error: apiError.message };
  }

  const data = (await response.json()) as { accessToken: string };
  const cookieStore = await cookies();

  cookieStore.set(AUTH_COOKIE_NAME, data.accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 8,
  });

  return { ok: true };
}

export async function logoutAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE_NAME);
  redirect('/login');
}

'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, useRef, useState, useTransition } from 'react';
import { loginAction } from '@/app/actions/auth.actions';
import { ApiErrorCode, ERROR_MESSAGES } from '@/lib/error-messages';
import { extractZodFieldErrors, loginFormSchema } from '@/lib/schemas';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get('redirect') || '/reservations';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isPending, startTransition] = useTransition();
  const inFlightRef = useRef(false);

  const isLocked = isPending || isRedirecting;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlightRef.current || isLocked) {
      return;
    }

    setServerError(null);

    const parsed = loginFormSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(extractZodFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    inFlightRef.current = true;

    startTransition(async () => {
      try {
        const result = await loginAction(parsed.data);
        if (!result.ok) {
          setServerError(
            result.error ?? ERROR_MESSAGES[ApiErrorCode.INVALID_CREDENTIALS],
          );
          inFlightRef.current = false;
          return;
        }

        setIsRedirecting(true);
        const safeRedirect =
          redirectTarget.startsWith('/') && !redirectTarget.startsWith('//')
            ? redirectTarget
            : '/reservations';
        router.push(safeRedirect);
        router.refresh();
      } catch {
        setServerError(ERROR_MESSAGES[ApiErrorCode.UNKNOWN_ERROR]);
        inFlightRef.current = false;
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-busy={isLocked}
      className="space-y-5"
      noValidate
    >
      {serverError && (
        <div
          role="alert"
          className="rounded-[2px] border border-red-500/50 border-l-4 border-l-red-500 bg-red-950/20 px-4 py-3 text-xs text-red-400"
        >
          {serverError}
        </div>
      )}

      <fieldset disabled={isLocked} className="space-y-5 disabled:opacity-70">
        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block font-mono text-[11px] font-medium tracking-wider text-neutral-300 uppercase"
          >
            E-mail corporativo
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nome@apexterminal.com"
            className={`w-full rounded-[2px] border bg-black px-3.5 py-2.5 text-sm text-white placeholder-neutral-600 outline-none transition focus:border-white disabled:cursor-not-allowed disabled:bg-neutral-950 disabled:text-neutral-500 ${
              fieldErrors.email ? 'border-red-500' : 'border-neutral-700'
            }`}
          />
          {fieldErrors.email && (
            <p className="mt-1.5 text-xs text-red-400">{fieldErrors.email}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-1.5 block font-mono text-[11px] font-medium tracking-wider text-neutral-300 uppercase"
          >
            Senha
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
            className={`w-full rounded-[2px] border bg-black px-3.5 py-2.5 text-sm text-white placeholder-neutral-600 outline-none transition focus:border-white disabled:cursor-not-allowed disabled:bg-neutral-950 disabled:text-neutral-500 ${
              fieldErrors.password ? 'border-red-500' : 'border-neutral-700'
            }`}
          />
          {fieldErrors.password && (
            <p className="mt-1.5 text-xs text-red-400">
              {fieldErrors.password}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isLocked}
          className="w-full rounded-[2px] border border-white bg-white px-4 py-2.5 font-mono text-xs font-semibold tracking-widest text-black uppercase transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isRedirecting
            ? 'Redirecionando...'
            : isPending
              ? 'Autenticando...'
              : 'Entrar'}
        </button>
      </fieldset>
    </form>
  );
}

'use client';

import { useTransition } from 'react';
import { ApiErrorCode, ERROR_MESSAGES } from '@/lib/error-messages';

interface ReservationsErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ReservationsError({
  error,
  reset,
}: ReservationsErrorProps) {
  const [isRetrying, startTransition] = useTransition();

  return (
    <div className="flex min-h-screen items-center justify-center bg-black px-4">
      <div className="w-full max-w-md rounded-[2px] border border-white bg-neutral-950 p-8">
        <p className="font-mono text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
          Falha de Comunicação
        </p>
        <h2 className="mt-1.5 text-lg font-semibold text-white">
          Não foi possível carregar as reservas
        </h2>
        <p className="mt-2 text-sm text-neutral-300">
          {error.message || ERROR_MESSAGES[ApiErrorCode.UNKNOWN_ERROR]}
        </p>
        <button
          type="button"
          disabled={isRetrying}
          aria-busy={isRetrying}
          onClick={() => startTransition(() => reset())}
          className="mt-6 rounded-[2px] border border-white bg-white px-4 py-2.5 font-mono text-xs font-semibold tracking-wider text-black uppercase transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isRetrying ? 'Tentando novamente...' : 'Tentar novamente'}
        </button>
      </div>
    </div>
  );
}

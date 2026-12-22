'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

interface PaginationControlsProps {
  page: number;
  totalPages: number;
  prevHref: string | null;
  nextHref: string | null;
}

export function PaginationControls({
  page,
  totalPages,
  prevHref,
  nextHref,
}: PaginationControlsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function navigate(href: string | null) {
    if (!href || isPending) {
      return;
    }
    startTransition(() => {
      router.push(href);
    });
  }

  return (
    <div
      aria-busy={isPending}
      className="flex items-center justify-between border-t border-neutral-800 bg-black px-5 py-3.5 font-mono text-xs text-neutral-400"
    >
      <span>
        PÁGINA <strong className="text-white">{page}</strong> /{' '}
        <strong className="text-white">{totalPages}</strong>
        {isPending && (
          <span className="ml-3 text-[11px] tracking-wider text-neutral-300 uppercase">
            Carregando...
          </span>
        )}
      </span>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!prevHref || isPending}
          onClick={() => navigate(prevHref)}
          className="rounded-[2px] border border-neutral-700 bg-black px-3 py-1.5 font-medium tracking-wider text-white uppercase transition hover:border-white hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:border-neutral-900 disabled:text-neutral-600 disabled:hover:bg-black disabled:hover:text-neutral-600"
        >
          ← Anterior
        </button>

        <button
          type="button"
          disabled={!nextHref || isPending}
          onClick={() => navigate(nextHref)}
          className="rounded-[2px] border border-neutral-700 bg-black px-3 py-1.5 font-medium tracking-wider text-white uppercase transition hover:border-white hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:border-neutral-900 disabled:text-neutral-600 disabled:hover:bg-black disabled:hover:text-neutral-600"
        >
          Próxima →
        </button>
      </div>
    </div>
  );
}

'use client';

import { useFormStatus } from 'react-dom';

export function LogoutButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="rounded-[2px] border border-neutral-700 bg-black px-3 py-1.5 font-mono text-xs tracking-wider text-neutral-200 uppercase transition hover:border-white hover:bg-white hover:text-black disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-40"
    >
      {pending ? 'Saindo...' : 'Sair'}
    </button>
  );
}

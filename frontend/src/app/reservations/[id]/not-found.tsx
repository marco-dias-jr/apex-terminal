import Link from 'next/link';

export default function ReservationNotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-black px-4">
      <div className="w-full max-w-md rounded-[2px] border border-neutral-800 bg-neutral-950 p-8">
        <p className="font-mono text-xs tracking-widest text-neutral-500 uppercase">
          HTTP 404
        </p>
        <h1 className="mt-2 text-xl font-semibold text-white">
          Reserva não encontrada
        </h1>
        <p className="mt-2 text-sm text-neutral-400">
          O registro solicitado não existe ou foi removido do terminal.
        </p>
        <Link
          href="/reservations"
          className="mt-6 inline-block rounded-[2px] border border-white bg-white px-4 py-2.5 font-mono text-xs font-semibold tracking-wider text-black uppercase transition hover:bg-neutral-200"
        >
          Voltar às reservas
        </Link>
      </div>
    </div>
  );
}

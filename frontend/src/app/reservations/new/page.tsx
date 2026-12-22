import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AppHeader } from '@/components/app-header';
import { NewReservationForm } from '@/components/new-reservation-form';
import { fetchActiveSlots } from '@/lib/api';
import { canOperateReservations, getSession } from '@/lib/auth';

function getTomorrowUtcDate(): string {
  const tomorrow = new Date();
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  return tomorrow.toISOString().slice(0, 10);
}

export default async function NewReservationPage() {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const canCreate = canOperateReservations(session.role);
  const slots = canCreate ? await fetchActiveSlots() : [];

  return (
    <div className="min-h-screen bg-black">
      <AppHeader user={session} />

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
        <div className="border-b border-neutral-800 pb-6">
          <Link
            href="/reservations"
            className="font-mono text-xs tracking-wider text-neutral-400 uppercase transition hover:text-white"
          >
            ← Voltar para Reservas
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white uppercase">
            Nova Reserva
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            Informe o recurso, o horário e os dados do responsável pela
            operação.
          </p>
        </div>

        {!canCreate ? (
          <div className="rounded-[2px] border border-neutral-700 border-l-4 border-l-white bg-neutral-950 p-6">
            <h2 className="font-mono text-sm font-semibold tracking-wider text-white uppercase">
              Acesso Somente Leitura
            </h2>
            <p className="mt-2 text-sm text-neutral-300">
              Seu perfil possui permissão apenas para consulta. Solicite à
              equipe de operações o registro de novas reservas.
            </p>
            <Link
              href="/reservations"
              className="mt-5 inline-block rounded-[2px] border border-white bg-white px-4 py-2 font-mono text-xs font-semibold tracking-wider text-black uppercase transition hover:bg-neutral-200"
            >
              Voltar à listagem
            </Link>
          </div>
        ) : (
          <div className="rounded-[2px] border border-neutral-800 bg-neutral-950 p-6 sm:p-8">
            <NewReservationForm
              slots={slots}
              defaultDate={getTomorrowUtcDate()}
            />
          </div>
        )}
      </main>
    </div>
  );
}

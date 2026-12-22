import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { AppHeader } from '@/components/app-header';
import { ReservationActions } from '@/components/reservation-actions';
import { StatusBadge } from '@/components/status-badge';
import { fetchReservationById } from '@/lib/api';
import { canOperateReservations, getSession } from '@/lib/auth';
import {
  formatUtcDateTime,
  PASSENGER_CATEGORY_LABELS,
  SLOT_TYPE_LABELS,
} from '@/lib/formatters';

interface ReservationDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: ReservationDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const reservation = await fetchReservationById(id);

  if (!reservation) {
    return { title: 'Reserva não encontrada — Apex Terminal' };
  }

  return {
    title: `${reservation.slot.code} · ${reservation.passenger.name} — Apex Terminal`,
  };
}

export default async function ReservationDetailPage({
  params,
}: ReservationDetailPageProps) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const { id } = await params;
  const reservation = await fetchReservationById(id);

  if (!reservation) {
    notFound();
  }

  const canMutate = canOperateReservations(session.role);

  const timeline = [
    { label: 'Solicitação registrada', value: reservation.createdAt },
    { label: 'Reserva confirmada', value: reservation.confirmedAt },
    { label: 'Check-in realizado', value: reservation.checkedInAt },
    { label: 'Atendimento concluído', value: reservation.completedAt },
    { label: 'Reserva cancelada', value: reservation.cancelledAt },
  ].filter((step) => Boolean(step.value));

  return (
    <div className="min-h-screen bg-black">
      <AppHeader user={session} />

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col justify-between gap-4 border-b border-neutral-800 pb-6 sm:flex-row sm:items-start">
          <div>
            <Link
              href="/reservations"
              className="font-mono text-xs tracking-wider text-neutral-400 uppercase transition hover:text-white"
            >
              ← Voltar para Reservas
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight text-white">
                {reservation.slot.code} — {reservation.slot.name}
              </h1>
              <StatusBadge status={reservation.status} />
            </div>
            <p className="mt-1 font-mono text-xs text-neutral-500">
              ID: {reservation.id}
            </p>
          </div>

          <div className="rounded-[2px] border border-neutral-700 bg-neutral-950 px-4 py-3 sm:text-right">
            <p className="font-mono text-[10px] font-medium tracking-widest text-neutral-400 uppercase">
              Horário Reservado
            </p>
            <p className="mt-1 font-mono text-sm font-semibold text-white">
              {formatUtcDateTime(reservation.scheduledAt)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <section className="rounded-[2px] border border-neutral-800 bg-neutral-950 p-6">
            <h2 className="font-mono text-xs font-semibold tracking-widest text-white uppercase">
              Recurso / Slot
            </h2>
            <dl className="mt-4 space-y-3 border-t border-neutral-800 pt-4 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-neutral-400">Código</dt>
                <dd className="font-mono font-medium text-white">
                  {reservation.slot.code}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-neutral-400">Nome</dt>
                <dd className="font-medium text-white">
                  {reservation.slot.name}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-neutral-400">Tipo</dt>
                <dd className="text-neutral-200">
                  {SLOT_TYPE_LABELS[reservation.slot.type]}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-neutral-400">Capacidade</dt>
                <dd className="font-mono text-neutral-200">
                  {reservation.slot.capacity}{' '}
                  {reservation.slot.capacity === 1
                    ? 'unidade'
                    : 'pessoas/unidades'}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-[2px] border border-neutral-800 bg-neutral-950 p-6">
            <h2 className="font-mono text-xs font-semibold tracking-widest text-white uppercase">
              Passageiro / Solicitante
            </h2>
            <dl className="mt-4 space-y-3 border-t border-neutral-800 pt-4 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-neutral-400">Nome</dt>
                <dd className="font-medium text-white">
                  {reservation.passenger.name}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-neutral-400">Categoria</dt>
                <dd className="text-neutral-200">
                  {PASSENGER_CATEGORY_LABELS[reservation.passenger.category]}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-neutral-400">Documento</dt>
                <dd className="font-mono text-neutral-200">
                  {reservation.passenger.document}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-neutral-400">E-mail</dt>
                <dd className="font-mono text-xs text-neutral-200">
                  {reservation.passenger.email}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        <section className="rounded-[2px] border border-neutral-800 bg-neutral-950 p-6">
          <h2 className="font-mono text-xs font-semibold tracking-widest text-white uppercase">
            Observações Operacionais
          </h2>
          <p className="mt-3 border-t border-neutral-800 pt-3 text-sm text-neutral-200">
            {reservation.notes ||
              'Nenhuma observação registrada para esta reserva.'}
          </p>
        </section>

        <section className="rounded-[2px] border border-neutral-800 bg-neutral-950 p-6">
          <h2 className="font-mono text-xs font-semibold tracking-widest text-white uppercase">
            Histórico do Ciclo de Vida
          </h2>
          <ul className="mt-4 space-y-2.5 border-t border-neutral-800 pt-4 text-sm">
            {timeline.map((step) => (
              <li
                key={step.label}
                className="flex items-center justify-between border-b border-neutral-900 pb-2 last:border-b-0 last:pb-0"
              >
                <span className="text-neutral-300">{step.label}</span>
                <span className="font-mono text-xs text-neutral-400">
                  {formatUtcDateTime(step.value!)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-[2px] border border-neutral-800 bg-neutral-950 p-6">
          <h2 className="mb-4 font-mono text-xs font-semibold tracking-widest text-white uppercase">
            Ações Operacionais
          </h2>

          {canMutate ? (
            <ReservationActions
              reservationId={reservation.id}
              status={reservation.status}
            />
          ) : (
            <p className="rounded-[2px] border border-neutral-800 bg-black px-4 py-3 text-sm text-neutral-400">
              Acesso somente leitura. Operações de confirmação, check-in e
              cancelamento são restritas à equipe de operações.
            </p>
          )}
        </section>
      </main>
    </div>
  );
}

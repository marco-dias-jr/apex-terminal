import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AppHeader } from '@/components/app-header';
import { PaginationControls } from '@/components/pagination-controls';
import { ReservationFilters } from '@/components/reservation-filters';
import { StatusBadge } from '@/components/status-badge';
import { fetchActiveSlots, fetchReservations } from '@/lib/api';
import { canOperateReservations, getSession } from '@/lib/auth';
import {
  formatUtcDateTime,
  PASSENGER_CATEGORY_LABELS,
  SLOT_TYPE_LABELS,
} from '@/lib/formatters';
import { reservationsQuerySchema } from '@/lib/schemas';

interface ReservationsPageProps {
  searchParams: Promise<{
    status?: string;
    date?: string;
    slotId?: string;
    page?: string;
  }>;
}

function buildPageHref(
  filters: { status?: string; date?: string; slotId?: string },
  page: number,
): string {
  const qs = new URLSearchParams();
  if (filters.status) qs.set('status', filters.status);
  if (filters.date) qs.set('date', filters.date);
  if (filters.slotId) qs.set('slotId', filters.slotId);
  qs.set('page', String(page));
  return `/reservations?${qs.toString()}`;
}

export default async function ReservationsPage({
  searchParams,
}: ReservationsPageProps) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const parsedQuery = reservationsQuerySchema.safeParse(await searchParams);
  if (!parsedQuery.success) {
    redirect('/reservations');
  }

  const { status, date, slotId, page = 1 } = parsedQuery.data;

  const [reservationsResult, slots] = await Promise.all([
    fetchReservations({ status, date, slotId, page, limit: 8 }),
    fetchActiveSlots(),
  ]);

  const { data: reservations, meta } = reservationsResult;
  const canCreate = canOperateReservations(session.role);

  return (
    <div className="min-h-screen bg-black">
      <AppHeader user={session} />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col justify-between gap-4 border-b border-neutral-800 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[10px] tracking-[0.2em] text-neutral-500 uppercase">
              Painel de Operações
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white uppercase">
              Reservas do Terminal
            </h1>
            <p className="mt-1 font-mono text-xs text-neutral-400">
              {meta.total}{' '}
              {meta.total === 1
                ? 'REGISTRO ENCONTRADO'
                : 'REGISTROS ENCONTRADOS'}{' '}
              · HORÁRIO PADRÃO UTC
            </p>
          </div>

          {canCreate ? (
            <Link
              href="/reservations/new"
              className="inline-flex items-center justify-center rounded-[2px] border border-white bg-white px-4 py-2.5 font-mono text-xs font-semibold tracking-widest text-black uppercase transition hover:bg-neutral-200"
            >
              + Nova Reserva
            </Link>
          ) : (
            <span className="inline-flex items-center rounded-[2px] border border-neutral-800 bg-neutral-950 px-3 py-2 font-mono text-[11px] tracking-wider text-neutral-400 uppercase">
              Acesso Somente Leitura
            </span>
          )}
        </div>

        <ReservationFilters
          key={`${status ?? ''}|${date ?? ''}|${slotId ?? ''}`}
          initialStatus={status ?? ''}
          initialDate={date ?? ''}
          initialSlotId={slotId ?? ''}
          slots={slots}
        />

        {reservations.length === 0 ? (
          <div className="rounded-[2px] border border-neutral-800 bg-neutral-950 px-6 py-14 text-center">
            <p className="text-base font-medium text-white">
              Nenhuma reserva encontrada para os filtros selecionados.
            </p>
            <p className="mt-1 text-sm text-neutral-400">
              Ajuste os critérios acima ou registre uma nova solicitação de
              slot.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-[2px] border border-neutral-800 bg-neutral-950">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-neutral-800 text-left text-sm">
                <thead className="bg-black font-mono text-[11px] font-medium tracking-widest text-neutral-400 uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Horário</th>
                    <th className="px-5 py-3.5">Recurso / Slot</th>
                    <th className="px-5 py-3.5">Passageiro / Solicitante</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/80">
                  {reservations.map((item) => (
                    <tr
                      key={item.id}
                      className="transition hover:bg-neutral-900/70"
                    >
                      <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-neutral-100">
                        {formatUtcDateTime(item.scheduledAt)}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-white">
                          <span className="mr-2 rounded-[2px] border border-neutral-700 bg-black px-1.5 py-0.5 font-mono text-[11px] text-neutral-200">
                            {item.slot.code}
                          </span>
                          {item.slot.name}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-neutral-500">
                          {SLOT_TYPE_LABELS[item.slot.type]}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-white">
                          {item.passenger.name}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-neutral-400">
                          {PASSENGER_CATEGORY_LABELS[item.passenger.category]} ·{' '}
                          {item.passenger.document}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <Link
                          href={`/reservations/${item.id}`}
                          className="inline-block rounded-[2px] border border-neutral-700 bg-black px-3 py-1.5 font-mono text-xs font-medium tracking-wider text-white uppercase transition hover:border-white hover:bg-white hover:text-black"
                        >
                          Detalhes →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <PaginationControls
              page={meta.page}
              totalPages={meta.totalPages}
              prevHref={
                meta.page > 1
                  ? buildPageHref({ status, date, slotId }, meta.page - 1)
                  : null
              }
              nextHref={
                meta.page < meta.totalPages
                  ? buildPageHref({ status, date, slotId }, meta.page + 1)
                  : null
              }
            />
          </div>
        )}
      </main>
    </div>
  );
}

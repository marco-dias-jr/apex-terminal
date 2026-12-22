'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { ReservationStatus, SlotItem } from '@/lib/types';

interface ReservationFiltersProps {
  initialStatus: string;
  initialDate: string;
  initialSlotId: string;
  slots: SlotItem[];
}

const STATUS_OPTIONS: Array<{ value: '' | ReservationStatus; label: string }> = [
  { value: '', label: 'Todos os status' },
  { value: 'PENDING', label: 'Pendente' },
  { value: 'CONFIRMED', label: 'Confirmada' },
  { value: 'CHECKED_IN', label: 'Check-in Realizado' },
  { value: 'COMPLETED', label: 'Concluída' },
  { value: 'CANCELLED', label: 'Cancelada' },
];

export function ReservationFilters({
  initialStatus,
  initialDate,
  initialSlotId,
  slots,
}: ReservationFiltersProps) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [date, setDate] = useState(initialDate);
  const [slotId, setSlotId] = useState(initialSlotId);
  const [isPending, startTransition] = useTransition();

  function applyFilters(next: {
    status: string;
    date: string;
    slotId: string;
  }) {
    if (isPending) {
      return;
    }

    const params = new URLSearchParams();
    if (next.status) params.set('status', next.status);
    if (next.date) params.set('date', next.date);
    if (next.slotId) params.set('slotId', next.slotId);
    params.set('page', '1');

    const query = params.toString();
    startTransition(() => {
      router.push(`/reservations${query ? `?${query}` : ''}`);
    });
  }

  function handleClear() {
    if (isPending) {
      return;
    }

    setStatus('');
    setDate('');
    setSlotId('');
    startTransition(() => {
      router.push('/reservations');
    });
  }

  const hasActiveFilters = Boolean(status || date || slotId);

  return (
    <div
      aria-busy={isPending}
      className="rounded-[2px] border border-neutral-800 bg-neutral-950 p-4"
    >
      <fieldset
        disabled={isPending}
        className="grid grid-cols-1 gap-3 disabled:opacity-60 sm:grid-cols-4"
      >
        <div>
          <label
            htmlFor="filter-status"
            className="mb-1.5 block font-mono text-[10px] font-medium tracking-widest text-neutral-400 uppercase"
          >
            Status
          </label>
          <select
            id="filter-status"
            value={status}
            onChange={(e) => {
              const nextStatus = e.target.value;
              setStatus(nextStatus);
              applyFilters({ status: nextStatus, date, slotId });
            }}
            className="w-full rounded-[2px] border border-neutral-700 bg-black px-3 py-2 text-sm text-white outline-none transition focus:border-white disabled:cursor-wait"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-date"
            className="mb-1.5 block font-mono text-[10px] font-medium tracking-widest text-neutral-400 uppercase"
          >
            Data (UTC)
          </label>
          <input
            id="filter-date"
            type="date"
            value={date}
            onChange={(e) => {
              const nextDate = e.target.value;
              setDate(nextDate);
              applyFilters({ status, date: nextDate, slotId });
            }}
            className="w-full rounded-[2px] border border-neutral-700 bg-black px-3 py-2 text-sm text-white outline-none transition focus:border-white disabled:cursor-wait"
          />
        </div>

        <div>
          <label
            htmlFor="filter-slot"
            className="mb-1.5 block font-mono text-[10px] font-medium tracking-widest text-neutral-400 uppercase"
          >
            Recurso / Slot
          </label>
          <select
            id="filter-slot"
            value={slotId}
            onChange={(e) => {
              const nextSlotId = e.target.value;
              setSlotId(nextSlotId);
              applyFilters({ status, date, slotId: nextSlotId });
            }}
            className="w-full rounded-[2px] border border-neutral-700 bg-black px-3 py-2 text-sm text-white outline-none transition focus:border-white disabled:cursor-wait"
          >
            <option value="">Todos os slots</option>
            {slots.map((slot) => (
              <option key={slot.id} value={slot.id}>
                {slot.code} — {slot.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end justify-end gap-2">
          {isPending && (
            <span className="self-center font-mono text-[11px] tracking-wider text-neutral-300 uppercase">
              Atualizando...
            </span>
          )}
          {hasActiveFilters && (
            <button
              type="button"
              disabled={isPending}
              onClick={handleClear}
              className="w-full rounded-[2px] border border-neutral-700 bg-black px-3 py-2 font-mono text-xs tracking-wider text-neutral-200 uppercase transition hover:border-white hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
            >
              Limpar
            </button>
          )}
        </div>
      </fieldset>
    </div>
  );
}

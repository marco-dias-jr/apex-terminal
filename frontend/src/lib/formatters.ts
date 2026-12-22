import { PassengerCategory, ReservationStatus, SlotType } from '@/lib/types';

export const STATUS_CONFIG: Record<
  ReservationStatus,
  { label: string; badgeClass: string; glyph: string }
> = {
  CONFIRMED: {
    label: 'CONFIRMADA',
    badgeClass: 'bg-white text-black border-white font-semibold',
    glyph: '■',
  },
  CHECKED_IN: {
    label: 'CHECK-IN',
    badgeClass:
      'bg-black text-white border-white font-semibold ring-1 ring-inset ring-white',
    glyph: '◆',
  },
  PENDING: {
    label: 'PENDENTE',
    badgeClass: 'bg-black text-neutral-200 border-dashed border-neutral-400',
    glyph: '□',
  },
  COMPLETED: {
    label: 'CONCLUÍDA',
    badgeClass: 'bg-neutral-900 text-neutral-300 border-neutral-700',
    glyph: '✓',
  },
  CANCELLED: {
    label: 'CANCELADA',
    badgeClass: 'bg-black text-neutral-500 border-neutral-800 line-through',
    glyph: '×',
  },
};

export const SLOT_TYPE_LABELS: Record<SlotType, string> = {
  VIP_LOUNGE: 'Sala VIP',
  GATE: 'Gate Executivo',
  HANGAR: 'Hangar',
  GROUND_SERVICE: 'Serviço de Solo',
};

export const PASSENGER_CATEGORY_LABELS: Record<PassengerCategory, string> = {
  VIP: 'Passageiro VIP',
  CREW: 'Tripulação',
  SERVICE_PROVIDER: 'Prestador de Serviço',
};

export function formatUtcDateTime(iso: string): string {
  const date = new Date(iso);
  return (
    new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'UTC',
    }).format(date) + ' UTC'
  );
}

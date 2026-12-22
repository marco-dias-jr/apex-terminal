import { STATUS_CONFIG } from '@/lib/formatters';
import { ReservationStatus } from '@/lib/types';

interface StatusBadgeProps {
  status: ReservationStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 font-mono text-[11px] tracking-wider uppercase ${config.badgeClass}`}
    >
      <span aria-hidden="true" className="text-[10px] leading-none">
        {config.glyph}
      </span>
      {config.label}
    </span>
  );
}

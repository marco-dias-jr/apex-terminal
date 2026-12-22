import Link from 'next/link';
import { logoutAction } from '@/app/actions/auth.actions';
import { LogoutButton } from '@/components/logout-button';
import { canOperateReservations } from '@/lib/auth';
import { SessionUser } from '@/lib/types';

interface AppHeaderProps {
  user: SessionUser;
}

const ROLE_BADGE_STYLES = {
  ADMIN: 'bg-white text-black border-white font-semibold',
  AGENT: 'bg-neutral-900 text-white border-neutral-400 font-medium',
  VIEWER: 'bg-black text-neutral-400 border-neutral-700',
};

export function AppHeader({ user }: AppHeaderProps) {
  const canCreate = canOperateReservations(user.role);

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-800 bg-black/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link href="/reservations" className="group block">
            <p className="text-sm font-semibold tracking-[0.2em] text-white uppercase">
              Apex Terminal
            </p>
            <p className="font-mono text-[10px] tracking-[0.14em] text-neutral-500 uppercase transition group-hover:text-neutral-300">
              Executive Aviation Ops
            </p>
          </Link>

          <nav className="hidden items-center gap-6 border-l border-neutral-800 pl-6 text-xs font-medium tracking-wider uppercase sm:flex">
            <Link
              href="/reservations"
              className="text-neutral-300 transition hover:text-white"
            >
              Reservas
            </Link>
            {canCreate && (
              <Link
                href="/reservations/new"
                className="text-neutral-300 transition hover:text-white"
              >
                Nova Reserva
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3.5">
          <div className="hidden text-right sm:block">
            <p className="text-xs font-medium text-white">{user.name}</p>
            <p className="font-mono text-[11px] text-neutral-500">
              {user.email}
            </p>
          </div>

          <span
            className={`rounded-[2px] border px-2 py-0.5 font-mono text-[10px] tracking-widest uppercase ${ROLE_BADGE_STYLES[user.role]}`}
          >
            {user.role}
          </span>

          <form action={logoutAction}>
            <LogoutButton />
          </form>
        </div>
      </div>
    </header>
  );
}

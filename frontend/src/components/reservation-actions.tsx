'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import {
  cancelReservationAction,
  checkInReservationAction,
  completeReservationAction,
  confirmReservationAction,
} from '@/app/actions/reservation.actions';
import { ReservationStatus } from '@/lib/types';
import { ApiErrorCode, ERROR_MESSAGES } from '@/lib/error-messages';

interface ReservationActionsProps {
  reservationId: string;
  status: ReservationStatus;
}

export function ReservationActions({
  reservationId,
  status,
}: ReservationActionsProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [activeAction, setActiveAction] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const inFlightRef = useRef(false);

  useEffect(() => {
    if (!showCancelModal) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !inFlightRef.current && !isPending) {
        setShowCancelModal(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showCancelModal, isPending]);

  function runAction(
    label: string,
    fn: (id: string) => Promise<{ ok: boolean; error?: string }>,
    successMessage: string,
  ) {
    if (inFlightRef.current || isPending) {
      return;
    }

    inFlightRef.current = true;
    setError(null);
    setFeedback(null);
    setActiveAction(label);

    startTransition(async () => {
      try {
        const result = await fn(reservationId);
        if (!result.ok) {
          setError(result.error ?? ERROR_MESSAGES[ApiErrorCode.UNKNOWN_ERROR]);
          setShowCancelModal(false);
          return;
        }

        setShowCancelModal(false);
        setFeedback(successMessage);
        router.refresh();
      } catch {
        setError(ERROR_MESSAGES[ApiErrorCode.UNKNOWN_ERROR]);
        setShowCancelModal(false);
      } finally {
        setActiveAction(null);
        inFlightRef.current = false;
      }
    });
  }

  const isImmutable = status === 'COMPLETED' || status === 'CANCELLED';

  return (
    <div aria-busy={isPending} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-[2px] border border-red-500/50 border-l-4 border-l-red-500 bg-red-950/20 px-4 py-3 text-xs text-red-400"
        >
          {error}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="rounded-[2px] border border-neutral-500 border-l-4 bg-black px-4 py-3 text-xs text-neutral-100"
        >
          {feedback}
        </div>
      )}

      {isImmutable ? (
        <div className="rounded-[2px] border border-neutral-800 bg-black px-4 py-3 text-xs text-neutral-400">
          {status === 'COMPLETED'
            ? 'Atendimento encerrado. Esta reserva não permite novas alterações.'
            : 'Reserva cancelada. Não há ações disponíveis para este registro.'}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          {status === 'PENDING' && (
            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                runAction(
                  'confirm',
                  confirmReservationAction,
                  'Reserva confirmada com sucesso.',
                )
              }
              className="rounded-[2px] border border-white bg-white px-4 py-2.5 font-mono text-xs font-semibold tracking-wider text-black uppercase transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isPending && activeAction === 'confirm'
                ? 'Confirmando...'
                : 'Confirmar'}
            </button>
          )}

          {status === 'CONFIRMED' && (
            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                runAction(
                  'checkin',
                  checkInReservationAction,
                  'Check-in registrado com sucesso.',
                )
              }
              className="rounded-[2px] border border-white bg-white px-4 py-2.5 font-mono text-xs font-semibold tracking-wider text-black uppercase transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isPending && activeAction === 'checkin'
                ? 'Registrando...'
                : 'Fazer Check-in'}
            </button>
          )}

          {status === 'CHECKED_IN' && (
            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                runAction(
                  'complete',
                  completeReservationAction,
                  'Atendimento concluído com sucesso.',
                )
              }
              className="rounded-[2px] border border-white bg-white px-4 py-2.5 font-mono text-xs font-semibold tracking-wider text-black uppercase transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isPending && activeAction === 'complete'
                ? 'Concluindo...'
                : 'Concluir'}
            </button>
          )}

          {(status === 'PENDING' || status === 'CONFIRMED') && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                if (isPending) return;
                setError(null);
                setShowCancelModal(true);
              }}
              className="rounded-[2px] border border-neutral-500 bg-black px-4 py-2.5 font-mono text-xs font-medium tracking-wider text-neutral-200 uppercase transition hover:border-white hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-40"
            >
              Cancelar Reserva
            </button>
          )}
        </div>
      )}

      {showCancelModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-busy={isPending}
          aria-labelledby="cancel-dialog-title"
          onClick={() => {
            if (!isPending && !inFlightRef.current) {
              setShowCancelModal(false);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 px-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[2px] border border-white bg-neutral-950 p-6"
          >
            <p className="font-mono text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
              Cancelamento de Reserva
            </p>
            <h3
              id="cancel-dialog-title"
              className="mt-1.5 text-lg font-semibold text-white"
            >
              Tem certeza que deseja cancelar esta reserva?
            </h3>
            <p className="mt-2.5 text-sm text-neutral-300">
              Esta ação não poderá ser desfeita. Cancelamentos só são permitidos
              com até 4 horas de antecedência do horário reservado.
            </p>
            <div className="mt-6 flex justify-end gap-3 border-t border-neutral-800 pt-4">
              <button
                type="button"
                disabled={isPending}
                onClick={() => {
                  if (!isPending) {
                    setShowCancelModal(false);
                  }
                }}
                className="rounded-[2px] border border-neutral-700 bg-black px-4 py-2 font-mono text-xs font-medium tracking-wider text-neutral-300 uppercase transition hover:border-white hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Voltar
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() =>
                  runAction(
                    'cancel',
                    cancelReservationAction,
                    'Reserva cancelada com sucesso.',
                  )
                }
                className="rounded-[2px] border border-white bg-white px-4 py-2 font-mono text-xs font-semibold tracking-wider text-black uppercase transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isPending && activeAction === 'cancel'
                  ? 'Cancelando...'
                  : 'Confirmar Cancelamento'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useRef, useState, useTransition } from 'react';
import { createReservationAction } from '@/app/actions/reservation.actions';
import { ApiErrorCode, ERROR_MESSAGES } from '@/lib/error-messages';
import { SLOT_TYPE_LABELS } from '@/lib/formatters';
import {
  CLOSED_TIME_SLOTS,
  createReservationFormSchema,
  CreateReservationFormValues,
  extractZodFieldErrors,
} from '@/lib/schemas';
import { PassengerCategory, SlotItem } from '@/lib/types';

interface NewReservationFormProps {
  slots: SlotItem[];
  defaultDate: string;
}

export function NewReservationForm({
  slots,
  defaultDate,
}: NewReservationFormProps) {
  const router = useRouter();
  const [slotId, setSlotId] = useState(slots[0]?.id ?? '');
  const [date, setDate] = useState(defaultDate);
  const [timeSlot, setTimeSlot] = useState('14:00');
  const [passengerName, setPassengerName] = useState('');
  const [passengerEmail, setPassengerEmail] = useState('');
  const [passengerDocument, setPassengerDocument] = useState('');
  const [passengerCategory, setPassengerCategory] =
    useState<PassengerCategory>('VIP');
  const [notes, setNotes] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isPending, startTransition] = useTransition();
  const inFlightRef = useRef(false);

  const isLocked = isPending || isRedirecting;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlightRef.current || isLocked) {
      return;
    }

    setApiError(null);

    const payload: CreateReservationFormValues = {
      slotId,
      date,
      timeSlot,
      passengerName,
      passengerEmail,
      passengerDocument,
      passengerCategory,
      notes,
    };

    const parsed = createReservationFormSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(extractZodFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    inFlightRef.current = true;

    startTransition(async () => {
      try {
        const result = await createReservationAction(parsed.data);
        if (!result.ok) {
          setApiError(result.error ?? ERROR_MESSAGES[ApiErrorCode.UNKNOWN_ERROR]);
          if (result.fieldErrors) {
            setFieldErrors(result.fieldErrors);
          }
          inFlightRef.current = false;
          return;
        }

        setIsRedirecting(true);
        if (result.reservationId) {
          router.push(`/reservations/${result.reservationId}`);
        } else {
          router.push('/reservations');
        }
        router.refresh();
      } catch {
        setApiError(ERROR_MESSAGES[ApiErrorCode.UNKNOWN_ERROR]);
        inFlightRef.current = false;
      }
    });
  }

  const nameError = fieldErrors.passengerName || fieldErrors['passenger.name'];
  const emailError =
    fieldErrors.passengerEmail || fieldErrors['passenger.email'];
  const documentError =
    fieldErrors.passengerDocument || fieldErrors['passenger.document'];
  const timeError = fieldErrors.timeSlot || fieldErrors.scheduledAt;

  return (
    <form
      onSubmit={handleSubmit}
      aria-busy={isLocked}
      className="space-y-6"
      noValidate
    >
      {apiError && (
        <div
          role="alert"
          className="rounded-[2px] border border-red-500/50 border-l-4 border-l-red-500 bg-red-950/20 px-4 py-3 text-xs text-red-400"
        >
          {apiError}
        </div>
      )}

      <fieldset disabled={isLocked} className="space-y-6 disabled:opacity-70">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="slotId"
              className="mb-1.5 block font-mono text-[11px] font-medium tracking-wider text-neutral-300 uppercase"
            >
              Recurso / Slot do Terminal
            </label>
            <select
              id="slotId"
              value={slotId}
              onChange={(e) => setSlotId(e.target.value)}
              className={`w-full rounded-[2px] border bg-black px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-white disabled:cursor-not-allowed disabled:bg-neutral-950 ${
                fieldErrors.slotId ? 'border-red-500' : 'border-neutral-700'
              }`}
            >
              <option value="">Selecione um slot</option>
              {slots.map((slot) => (
                <option key={slot.id} value={slot.id}>
                  {slot.code} — {slot.name} ({SLOT_TYPE_LABELS[slot.type]} ·
                  Cap. {slot.capacity})
                </option>
              ))}
            </select>
            {fieldErrors.slotId && (
              <p className="mt-1.5 text-xs text-red-400">
                {fieldErrors.slotId}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="date"
              className="mb-1.5 block font-mono text-[11px] font-medium tracking-wider text-neutral-300 uppercase"
            >
              Data (UTC)
            </label>
            <input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`w-full rounded-[2px] border bg-black px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-white disabled:cursor-not-allowed disabled:bg-neutral-950 ${
                fieldErrors.date ? 'border-red-500' : 'border-neutral-700'
              }`}
            />
            {fieldErrors.date && (
              <p className="mt-1.5 text-xs text-red-400">{fieldErrors.date}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="timeSlot"
              className="mb-1.5 block font-mono text-[11px] font-medium tracking-wider text-neutral-300 uppercase"
            >
              Horário (UTC)
            </label>
            <select
              id="timeSlot"
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              className={`w-full rounded-[2px] border bg-black px-3.5 py-2.5 font-mono text-sm text-white outline-none transition focus:border-white disabled:cursor-not-allowed disabled:bg-neutral-950 ${
                timeError ? 'border-red-500' : 'border-neutral-700'
              }`}
            >
              {CLOSED_TIME_SLOTS.map((block) => (
                <option key={block} value={block}>
                  {block} UTC
                </option>
              ))}
            </select>
            {timeError && (
              <p className="mt-1.5 text-xs text-red-400">{timeError}</p>
            )}
          </div>
        </div>

        <div className="border-t border-neutral-800 pt-5">
          <h2 className="mb-4 font-mono text-xs font-semibold tracking-widest text-white uppercase">
            Dados do Passageiro / Solicitante
          </h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="passengerName"
                className="mb-1.5 block font-mono text-[11px] font-medium tracking-wider text-neutral-300 uppercase"
              >
                Nome completo
              </label>
              <input
                id="passengerName"
                type="text"
                value={passengerName}
                onChange={(e) => setPassengerName(e.target.value)}
                placeholder="Ex: Henrique Vasconcelos"
                className={`w-full rounded-[2px] border bg-black px-3.5 py-2.5 text-sm text-white placeholder-neutral-600 outline-none transition focus:border-white disabled:cursor-not-allowed disabled:bg-neutral-950 ${
                  nameError ? 'border-red-500' : 'border-neutral-700'
                }`}
              />
              {nameError && (
                <p className="mt-1.5 text-xs text-red-400">{nameError}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="passengerEmail"
                className="mb-1.5 block font-mono text-[11px] font-medium tracking-wider text-neutral-300 uppercase"
              >
                E-mail
              </label>
              <input
                id="passengerEmail"
                type="email"
                value={passengerEmail}
                onChange={(e) => setPassengerEmail(e.target.value)}
                placeholder="passageiro@empresa.com"
                className={`w-full rounded-[2px] border bg-black px-3.5 py-2.5 text-sm text-white placeholder-neutral-600 outline-none transition focus:border-white disabled:cursor-not-allowed disabled:bg-neutral-950 ${
                  emailError ? 'border-red-500' : 'border-neutral-700'
                }`}
              />
              {emailError && (
                <p className="mt-1.5 text-xs text-red-400">{emailError}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="passengerDocument"
                className="mb-1.5 block font-mono text-[11px] font-medium tracking-wider text-neutral-300 uppercase"
              >
                Passaporte / ANAC / Documento
              </label>
              <input
                id="passengerDocument"
                type="text"
                value={passengerDocument}
                onChange={(e) => setPassengerDocument(e.target.value)}
                placeholder="Ex: PASS-BR-904122"
                className={`w-full rounded-[2px] border bg-black px-3.5 py-2.5 font-mono text-sm text-white placeholder-neutral-600 outline-none transition focus:border-white disabled:cursor-not-allowed disabled:bg-neutral-950 ${
                  documentError ? 'border-red-500' : 'border-neutral-700'
                }`}
              />
              {documentError && (
                <p className="mt-1.5 text-xs text-red-400">{documentError}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="passengerCategory"
                className="mb-1.5 block font-mono text-[11px] font-medium tracking-wider text-neutral-300 uppercase"
              >
                Categoria
              </label>
              <select
                id="passengerCategory"
                value={passengerCategory}
                onChange={(e) =>
                  setPassengerCategory(e.target.value as PassengerCategory)
                }
                className={`w-full rounded-[2px] border bg-black px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-white disabled:cursor-not-allowed disabled:bg-neutral-950 ${
                  fieldErrors.passengerCategory
                    ? 'border-red-500'
                    : 'border-neutral-700'
                }`}
              >
                <option value="VIP">Passageiro VIP</option>
                <option value="CREW">Tripulação</option>
                <option value="SERVICE_PROVIDER">Prestador de Serviço</option>
              </select>
              {fieldErrors.passengerCategory && (
                <p className="mt-1.5 text-xs text-red-400">
                  {fieldErrors.passengerCategory}
                </p>
              )}
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="notes"
            className="mb-1.5 block font-mono text-[11px] font-medium tracking-wider text-neutral-300 uppercase"
          >
            Observações operacionais (opcional)
          </label>
          <textarea
            id="notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Prefixo da aeronave, catering especial, transfer executivo..."
            className={`w-full rounded-[2px] border bg-black px-3.5 py-2.5 text-sm text-white placeholder-neutral-600 outline-none transition focus:border-white disabled:cursor-not-allowed disabled:bg-neutral-950 ${
              fieldErrors.notes ? 'border-red-500' : 'border-neutral-700'
            }`}
          />
          {fieldErrors.notes && (
            <p className="mt-1.5 text-xs text-red-400">{fieldErrors.notes}</p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-neutral-800 pt-5">
          <Link
            href="/reservations"
            aria-disabled={isLocked}
            tabIndex={isLocked ? -1 : undefined}
            onClick={(e) => {
              if (isLocked) {
                e.preventDefault();
              }
            }}
            className={`rounded-[2px] border border-neutral-700 bg-black px-4 py-2.5 font-mono text-xs font-medium tracking-wider text-neutral-300 uppercase transition hover:border-white hover:text-white ${
              isLocked ? 'pointer-events-none opacity-40' : ''
            }`}
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={isLocked}
            className="rounded-[2px] border border-white bg-white px-5 py-2.5 font-mono text-xs font-semibold tracking-widest text-black uppercase transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRedirecting
              ? 'Redirecionando...'
              : isPending
                ? 'Salvando...'
                : 'Criar Reserva'}
          </button>
        </div>
      </fieldset>
    </form>
  );
}

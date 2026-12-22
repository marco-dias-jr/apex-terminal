'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { getApiBaseUrl, parseApiError } from '@/lib/api';
import { getAccessToken } from '@/lib/auth';
import { ApiErrorCode, ERROR_MESSAGES } from '@/lib/error-messages';
import {
  createReservationFormSchema,
  CreateReservationFormValues,
  extractZodFieldErrors,
} from '@/lib/schemas';

export interface MutationActionResult {
  ok: boolean;
  reservationId?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
}

async function authenticatedMutation(
  path: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  body?: unknown,
): Promise<Response | MutationActionResult> {
  const token = await getAccessToken();
  if (!token) {
    return {
      ok: false,
      error: ERROR_MESSAGES[ApiErrorCode.SESSION_EXPIRED],
    };
  }

  try {
    return await fetch(`${getApiBaseUrl()}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
  } catch {
    return {
      ok: false,
      error: ERROR_MESSAGES[ApiErrorCode.NETWORK_ERROR],
    };
  }
}

export async function createReservationAction(
  values: CreateReservationFormValues,
): Promise<MutationActionResult> {
  const parsed = createReservationFormSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Corrija os campos destacados antes de enviar.',
      fieldErrors: extractZodFieldErrors(parsed.error),
    };
  }

  const {
    slotId,
    date,
    timeSlot,
    passengerName,
    passengerEmail,
    passengerDocument,
    passengerCategory,
    notes,
  } = parsed.data;

  const scheduledAt = new Date(`${date}T${timeSlot}:00.000Z`).toISOString();

  const resOrError = await authenticatedMutation('/reservations', 'POST', {
    slotId,
    scheduledAt,
    passenger: {
      name: passengerName,
      email: passengerEmail,
      document: passengerDocument,
      category: passengerCategory,
    },
    notes: notes || undefined,
  });

  if (!(resOrError instanceof Response)) {
    return resOrError;
  }

  if (!resOrError.ok) {
    const apiError = await parseApiError(resOrError);
    const fieldErrors: Record<string, string> = {};
    if (apiError.fieldErrors) {
      for (const item of apiError.fieldErrors) {
        fieldErrors[item.field] = item.message;
      }
    }
    return {
      ok: false,
      error: apiError.message,
      fieldErrors: Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined,
    };
  }

  const data = (await resOrError.json()) as { reservation: { id: string } };
  revalidateTag('reservations');
  revalidatePath('/reservations');

  return { ok: true, reservationId: data.reservation.id };
}

async function runReservationTransition(
  id: string,
  path: string,
  method: 'PATCH' | 'DELETE',
): Promise<MutationActionResult> {
  const resOrError = await authenticatedMutation(path, method);

  if (!(resOrError instanceof Response)) {
    return resOrError;
  }

  if (!resOrError.ok) {
    const apiError = await parseApiError(resOrError);
    return { ok: false, error: apiError.message };
  }

  revalidateTag('reservations');
  revalidateTag(`reservation-${id}`);
  revalidatePath('/reservations');
  revalidatePath(`/reservations/${id}`);

  return { ok: true, reservationId: id };
}

export async function confirmReservationAction(
  id: string,
): Promise<MutationActionResult> {
  return runReservationTransition(
    id,
    `/reservations/${encodeURIComponent(id)}/confirm`,
    'PATCH',
  );
}

export async function checkInReservationAction(
  id: string,
): Promise<MutationActionResult> {
  return runReservationTransition(
    id,
    `/reservations/${encodeURIComponent(id)}/checkin`,
    'PATCH',
  );
}

export async function completeReservationAction(
  id: string,
): Promise<MutationActionResult> {
  return runReservationTransition(
    id,
    `/reservations/${encodeURIComponent(id)}/complete`,
    'PATCH',
  );
}

export async function cancelReservationAction(
  id: string,
): Promise<MutationActionResult> {
  return runReservationTransition(
    id,
    `/reservations/${encodeURIComponent(id)}`,
    'DELETE',
  );
}

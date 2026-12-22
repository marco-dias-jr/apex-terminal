import { redirect } from 'next/navigation';
import { cache } from 'react';
import { getAccessToken } from './auth';
import { ApiErrorCode, ERROR_MESSAGES, getErrorMessage } from './error-messages';
import {
  ApiErrorPayload,
  PaginatedReservationsResponse,
  ReservationItem,
  SlotItem,
} from './types';

export function getApiBaseUrl(): string {
  return (process.env.API_URL ?? 'http://localhost:3333').replace(/\/$/, '');
}

export class ApiRequestError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly code?: string,
    public readonly fieldErrors?: Array<{ field: string; message: string }>,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

export async function parseApiError(response: Response): Promise<ApiRequestError> {
  let payload: ApiErrorPayload = {};

  try {
    payload = (await response.json()) as ApiErrorPayload;
  } catch {
    // Non-JSON response fallback
  }

  const statusCode = payload.statusCode ?? response.status;
  const message = getErrorMessage(payload.code, statusCode);

  return new ApiRequestError(
    statusCode,
    message,
    payload.code,
    payload.errors,
  );
}

interface FetchOptions {
  tags?: string[];
  revalidate?: number;
}

async function apiGet<T>(path: string, options?: FetchOptions): Promise<T> {
  const token = await getAccessToken();
  if (!token) {
    redirect('/login');
  }

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      next: {
        tags: options?.tags,
        revalidate: options?.revalidate ?? 0,
      },
    });
  } catch {
    throw new ApiRequestError(
      503,
      ERROR_MESSAGES[ApiErrorCode.NETWORK_ERROR],
      ApiErrorCode.NETWORK_ERROR,
    );
  }

  if (response.status === 401) {
    redirect('/login');
  }

  if (!response.ok) {
    throw await parseApiError(response);
  }

  return (await response.json()) as T;
}

export async function fetchReservations(params: {
  status?: string;
  date?: string;
  slotId?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedReservationsResponse> {
  const search = new URLSearchParams();
  if (params.status) search.set('status', params.status);
  if (params.date) search.set('date', params.date);
  if (params.slotId) search.set('slotId', params.slotId);
  if (params.page) search.set('page', String(params.page));
  if (params.limit) search.set('limit', String(params.limit));

  const query = search.toString();
  return apiGet<PaginatedReservationsResponse>(
    `/reservations${query ? `?${query}` : ''}`,
    { tags: ['reservations'], revalidate: 30 },
  );
}

// React.cache() deduplicates GET /reservations/:id within the same server render pass (e.g., generateMetadata + Page).
export const fetchReservationById = cache(
  async (id: string): Promise<ReservationItem | null> => {
    try {
      const data = await apiGet<{ reservation: ReservationItem }>(
        `/reservations/${encodeURIComponent(id)}`,
        { tags: ['reservations', `reservation-${id}`], revalidate: 30 },
      );
      return data.reservation;
    } catch (error) {
      if (
        error instanceof ApiRequestError &&
        (error.statusCode === 404 || error.statusCode === 400)
      ) {
        return null;
      }
      throw error;
    }
  },
);

export const fetchActiveSlots = cache(async (): Promise<SlotItem[]> => {
  const data = await apiGet<{ slots: SlotItem[] }>('/slots', {
    tags: ['slots'],
    revalidate: 300,
  });
  return data.slots;
});

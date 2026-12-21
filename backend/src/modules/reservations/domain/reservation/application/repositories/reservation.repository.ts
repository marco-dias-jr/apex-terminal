import {
  Reservation,
  ReservationStatus,
} from '../../enterprise/entities/reservation';
import { ReservationDetails } from '../../enterprise/entities/reservation-details';

export interface ListReservationsFilter {
  status?: ReservationStatus;
  date?: string; // YYYY-MM-DD (UTC date filter)
  slotId?: string;
  page: number;
  limit: number;
}

export interface PaginatedReservationsResult {
  items: ReservationDetails[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export abstract class ReservationRepository {
  abstract findById(id: string): Promise<Reservation | null>;
  abstract findDetailsById(id: string): Promise<ReservationDetails | null>;
  abstract findManyWithDetails(
    filter: ListReservationsFilter,
  ): Promise<PaginatedReservationsResult>;
  abstract existsActiveBySlotAndDate(
    slotId: string,
    scheduledAt: Date,
    excludeReservationId?: string,
  ): Promise<boolean>;
  abstract create(reservation: Reservation): Promise<void>;
  abstract save(reservation: Reservation): Promise<void>;
}

import { Either, right } from '../../../../../../core/either';
import { ReservationStatus } from '../../enterprise/entities/reservation';
import {
  PaginatedReservationsResult,
  ReservationRepository,
} from '../repositories/reservation.repository';

export interface ListReservationsUseCaseRequest {
  status?: ReservationStatus;
  date?: string;
  slotId?: string;
  page?: number;
  limit?: number;
}

export type ListReservationsUseCaseResponse = Either<
  never,
  PaginatedReservationsResult
>;

export class ListReservationsUseCase {
  constructor(private readonly reservationRepository: ReservationRepository) {}

  async execute(
    request: ListReservationsUseCaseRequest = {},
  ): Promise<ListReservationsUseCaseResponse> {
    const page = Math.max(1, request.page ?? 1);
    const limit = Math.min(50, Math.max(1, request.limit ?? 10));

    const result = await this.reservationRepository.findManyWithDetails({
      status: request.status,
      date: request.date,
      slotId: request.slotId,
      page,
      limit,
    });

    return right(result);
  }
}

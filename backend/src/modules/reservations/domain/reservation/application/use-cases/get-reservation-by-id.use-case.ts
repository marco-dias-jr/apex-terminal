import { Either, left, right } from '../../../../../../core/either';
import { ReservationDetails } from '../../enterprise/entities/reservation-details';
import { ReservationNotFoundError } from '../errors/reservation-not-found.error';
import { ReservationRepository } from '../repositories/reservation.repository';

export interface GetReservationByIdUseCaseRequest {
  reservationId: string;
}

export type GetReservationByIdUseCaseResponse = Either<
  ReservationNotFoundError,
  { reservationDetails: ReservationDetails }
>;

export class GetReservationByIdUseCase {
  constructor(private readonly reservationRepository: ReservationRepository) {}

  async execute(
    request: GetReservationByIdUseCaseRequest,
  ): Promise<GetReservationByIdUseCaseResponse> {
    const reservationDetails =
      await this.reservationRepository.findDetailsById(request.reservationId);

    if (!reservationDetails) {
      return left(new ReservationNotFoundError(request.reservationId));
    }

    return right({ reservationDetails });
  }
}

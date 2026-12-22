import { Either, left, right } from '../../../../../../core/either';
import { Reservation, UserRole } from '../../enterprise/entities/reservation';
import { ImmutableReservationError } from '../errors/immutable-reservation.error';
import { InsufficientPermissionError } from '../errors/insufficient-permission.error';
import { InvalidReservationTransitionError } from '../errors/invalid-reservation-transition.error';
import { ReservationNotFoundError } from '../errors/reservation-not-found.error';
import { ReservationRepository } from '../repositories/reservation.repository';

export interface CheckInReservationUseCaseRequest {
  reservationId: string;
  actorId: string;
  actorRole: UserRole;
  now?: Date;
}

export type CheckInReservationUseCaseError =
  | InsufficientPermissionError
  | ReservationNotFoundError
  | ImmutableReservationError
  | InvalidReservationTransitionError;

export type CheckInReservationUseCaseResponse = Either<
  CheckInReservationUseCaseError,
  { reservation: Reservation }
>;

export class CheckInReservationUseCase {
  constructor(private readonly reservationRepository: ReservationRepository) {}

  async execute(
    request: CheckInReservationUseCaseRequest,
  ): Promise<CheckInReservationUseCaseResponse> {
    if (request.actorRole !== 'ADMIN' && request.actorRole !== 'AGENT') {
      return left(
        new InsufficientPermissionError(
          request.actorRole,
          'check-in reservation',
        ),
      );
    }

    const reservation = await this.reservationRepository.findById(
      request.reservationId,
    );

    if (!reservation) {
      return left(new ReservationNotFoundError(request.reservationId));
    }

    const transitionResult = reservation.checkIn(request.now);
    if (transitionResult.isLeft()) {
      return left(transitionResult.value);
    }

    await this.reservationRepository.save(reservation);

    return right({ reservation });
  }
}

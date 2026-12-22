import { Either, left, right } from '../../../../../../core/either';
import { Reservation, UserRole } from '../../enterprise/entities/reservation';
import { CancellationWindowExpiredError } from '../errors/cancellation-window-expired.error';
import { ImmutableReservationError } from '../errors/immutable-reservation.error';
import { InsufficientPermissionError } from '../errors/insufficient-permission.error';
import { InvalidReservationTransitionError } from '../errors/invalid-reservation-transition.error';
import { ReservationNotFoundError } from '../errors/reservation-not-found.error';
import { ReservationRepository } from '../repositories/reservation.repository';

export interface CancelReservationUseCaseRequest {
  reservationId: string;
  actorId: string;
  actorRole: UserRole;
  now?: Date;
}

export type CancelReservationUseCaseError =
  | InsufficientPermissionError
  | ReservationNotFoundError
  | ImmutableReservationError
  | InvalidReservationTransitionError
  | CancellationWindowExpiredError;

export type CancelReservationUseCaseResponse = Either<
  CancelReservationUseCaseError,
  { reservation: Reservation }
>;

export class CancelReservationUseCase {
  constructor(private readonly reservationRepository: ReservationRepository) {}

  async execute(
    request: CancelReservationUseCaseRequest,
  ): Promise<CancelReservationUseCaseResponse> {
    if (request.actorRole !== 'ADMIN' && request.actorRole !== 'AGENT') {
      return left(
        new InsufficientPermissionError(
          request.actorRole,
          'cancel reservation',
        ),
      );
    }

    const reservation = await this.reservationRepository.findById(
      request.reservationId,
    );

    if (!reservation) {
      return left(new ReservationNotFoundError(request.reservationId));
    }

    const transitionResult = reservation.cancel(request.now);
    if (transitionResult.isLeft()) {
      return left(transitionResult.value);
    }

    await this.reservationRepository.save(reservation);

    return right({ reservation });
  }
}

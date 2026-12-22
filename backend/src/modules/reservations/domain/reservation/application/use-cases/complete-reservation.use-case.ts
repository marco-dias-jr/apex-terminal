import { Either, left, right } from '../../../../../../core/either';
import { Reservation, UserRole } from '../../enterprise/entities/reservation';
import { ImmutableReservationError } from '../errors/immutable-reservation.error';
import { InsufficientPermissionError } from '../errors/insufficient-permission.error';
import { InvalidReservationTransitionError } from '../errors/invalid-reservation-transition.error';
import { ReservationNotFoundError } from '../errors/reservation-not-found.error';
import { ReservationRepository } from '../repositories/reservation.repository';

export interface CompleteReservationUseCaseRequest {
  reservationId: string;
  actorId: string;
  actorRole: UserRole;
  now?: Date;
}

export type CompleteReservationUseCaseError =
  | InsufficientPermissionError
  | ReservationNotFoundError
  | ImmutableReservationError
  | InvalidReservationTransitionError;

export type CompleteReservationUseCaseResponse = Either<
  CompleteReservationUseCaseError,
  { reservation: Reservation }
>;

export class CompleteReservationUseCase {
  constructor(private readonly reservationRepository: ReservationRepository) {}

  async execute(
    request: CompleteReservationUseCaseRequest,
  ): Promise<CompleteReservationUseCaseResponse> {
    if (request.actorRole !== 'ADMIN' && request.actorRole !== 'AGENT') {
      return left(
        new InsufficientPermissionError(
          request.actorRole,
          'complete reservation',
        ),
      );
    }

    const reservation = await this.reservationRepository.findById(
      request.reservationId,
    );

    if (!reservation) {
      return left(new ReservationNotFoundError(request.reservationId));
    }

    const transitionResult = reservation.complete(request.now);
    if (transitionResult.isLeft()) {
      return left(transitionResult.value);
    }

    await this.reservationRepository.save(reservation);

    return right({ reservation });
  }
}

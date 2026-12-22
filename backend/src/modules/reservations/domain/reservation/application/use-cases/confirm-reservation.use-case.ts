import { Either, left, right } from '../../../../../../core/either';
import { DomainEvents } from '../../../../../../core/events/domain-events';
import { Reservation, UserRole } from '../../enterprise/entities/reservation';
import { ImmutableReservationError } from '../errors/immutable-reservation.error';
import { InsufficientPermissionError } from '../errors/insufficient-permission.error';
import { InvalidReservationTransitionError } from '../errors/invalid-reservation-transition.error';
import { ReservationNotFoundError } from '../errors/reservation-not-found.error';
import { SlotNotAvailableError } from '../errors/slot-not-available.error';
import { ReservationRepository } from '../repositories/reservation.repository';

export interface ConfirmReservationUseCaseRequest {
  reservationId: string;
  actorId: string;
  actorRole: UserRole;
  now?: Date;
}

export type ConfirmReservationUseCaseError =
  | InsufficientPermissionError
  | ReservationNotFoundError
  | ImmutableReservationError
  | InvalidReservationTransitionError
  | SlotNotAvailableError;

export type ConfirmReservationUseCaseResponse = Either<
  ConfirmReservationUseCaseError,
  { reservation: Reservation }
>;

export class ConfirmReservationUseCase {
  constructor(private readonly reservationRepository: ReservationRepository) {}

  async execute(
    request: ConfirmReservationUseCaseRequest,
  ): Promise<ConfirmReservationUseCaseResponse> {
    if (request.actorRole !== 'ADMIN' && request.actorRole !== 'AGENT') {
      return left(
        new InsufficientPermissionError(
          request.actorRole,
          'confirm reservation',
        ),
      );
    }

    const reservation = await this.reservationRepository.findById(
      request.reservationId,
    );

    if (!reservation) {
      return left(new ReservationNotFoundError(request.reservationId));
    }

    if (reservation.isImmutable()) {
      return left(
        new ImmutableReservationError(
          reservation.id.toString(),
          reservation.status,
        ),
      );
    }

    if (reservation.status !== 'PENDING') {
      return left(
        new InvalidReservationTransitionError(reservation.status, 'CONFIRMED'),
      );
    }

    // Application-level conflict check (enables deterministic unit tests and early rejection).
    const hasConflict =
      await this.reservationRepository.existsActiveBySlotAndDate(
        reservation.slotId.toString(),
        reservation.scheduledAt,
        reservation.id.toString(),
      );

    if (hasConflict) {
      return left(
        new SlotNotAvailableError(
          reservation.slotId.toString(),
          reservation.scheduledAt,
        ),
      );
    }

    const transitionResult = reservation.confirm(request.actorId, request.now);
    if (transitionResult.isLeft()) {
      return left(transitionResult.value);
    }

    // Persistence safety net: under concurrent requests, SQLite's partial unique index
    // rejects the second transaction with P2002, translated by the repository into SlotNotAvailableError.
    try {
      await this.reservationRepository.save(reservation);
    } catch (error) {
      DomainEvents.clearAggregate(reservation.id);
      if (error instanceof SlotNotAvailableError) {
        return left(error);
      }
      throw error;
    }

    return right({ reservation });
  }
}

import { DomainError } from '../../../../../../core/errors/domain-error';

export class ImmutableReservationError extends DomainError {
  readonly code = 'IMMUTABLE_RESERVATION';

  constructor(reservationId: string, status: string) {
    super(
      `Reservation "${reservationId}" is in terminal status "${status}" and cannot be modified.`,
    );
  }
}

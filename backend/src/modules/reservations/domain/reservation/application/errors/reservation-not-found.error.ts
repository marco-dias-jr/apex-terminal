import { DomainError } from '../../../../../../core/errors/domain-error';

export class ReservationNotFoundError extends DomainError {
  readonly code = 'RESERVATION_NOT_FOUND';

  constructor(reservationId: string) {
    super(`Reservation "${reservationId}" was not found.`);
  }
}

import { DomainError } from '../../../../../../core/errors/domain-error';

export class InvalidReservationTransitionError extends DomainError {
  readonly code = 'INVALID_RESERVATION_TRANSITION';

  constructor(currentStatus: string, targetStatus: string) {
    super(
      `Cannot transition reservation from "${currentStatus}" to "${targetStatus}".`,
    );
  }
}

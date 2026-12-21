import { DomainError } from '../../../../../../core/errors/domain-error';

export class InvalidSlotScheduleError extends DomainError {
  readonly code = 'INVALID_SLOT_SCHEDULE';

  constructor(reason: string) {
    super(reason);
  }
}

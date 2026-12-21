import { DomainError } from '../../../../../../core/errors/domain-error';

export class SlotNotFoundError extends DomainError {
  readonly code = 'SLOT_NOT_FOUND';

  constructor(slotId: string) {
    super(`Slot "${slotId}" was not found or is inactive.`);
  }
}

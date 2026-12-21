import { DomainError } from '../../../../../../core/errors/domain-error';

export class SlotNotAvailableError extends DomainError {
  readonly code = 'SLOT_NOT_AVAILABLE';

  constructor(slotId: string, scheduledAt: Date) {
    super(
      `Slot "${slotId}" is already reserved for ${scheduledAt.toISOString()}.`,
    );
  }
}

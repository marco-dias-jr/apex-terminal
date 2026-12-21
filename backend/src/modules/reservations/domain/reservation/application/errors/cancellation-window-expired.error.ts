import { DomainError } from '../../../../../../core/errors/domain-error';

export class CancellationWindowExpiredError extends DomainError {
  readonly code = 'CANCELLATION_WINDOW_EXPIRED';

  constructor(scheduledAt: Date, attemptedAt: Date) {
    super(
      `Cancellations require at least 4 hours advance notice before ${scheduledAt.toISOString()} (attempted at ${attemptedAt.toISOString()}).`,
    );
  }
}

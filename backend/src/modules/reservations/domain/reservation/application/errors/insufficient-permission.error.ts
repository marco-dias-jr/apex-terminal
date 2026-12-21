import { DomainError } from '../../../../../../core/errors/domain-error';

export class InsufficientPermissionError extends DomainError {
  readonly code = 'INSUFFICIENT_PERMISSION';

  constructor(role: string, action: string) {
    super(`Role "${role}" does not have permission to perform "${action}".`);
  }
}

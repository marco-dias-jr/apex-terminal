import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DomainError } from '../../../../../core/errors/domain-error';
import { CancellationWindowExpiredError } from '../../../domain/reservation/application/errors/cancellation-window-expired.error';
import { ImmutableReservationError } from '../../../domain/reservation/application/errors/immutable-reservation.error';
import { InsufficientPermissionError } from '../../../domain/reservation/application/errors/insufficient-permission.error';
import { InvalidReservationTransitionError } from '../../../domain/reservation/application/errors/invalid-reservation-transition.error';
import { InvalidSlotScheduleError } from '../../../domain/reservation/application/errors/invalid-slot-schedule.error';
import { ReservationNotFoundError } from '../../../domain/reservation/application/errors/reservation-not-found.error';
import { SlotNotAvailableError } from '../../../domain/reservation/application/errors/slot-not-available.error';
import { SlotNotFoundError } from '../../../domain/reservation/application/errors/slot-not-found.error';

export function mapDomainErrorToHttpException(error: DomainError): HttpException {
  if (error instanceof InsufficientPermissionError) {
    return new ForbiddenException({
      statusCode: 403,
      code: error.code,
      message: error.message,
    });
  }

  if (
    error instanceof ReservationNotFoundError ||
    error instanceof SlotNotFoundError
  ) {
    return new NotFoundException({
      statusCode: 404,
      code: error.code,
      message: error.message,
    });
  }

  if (error instanceof SlotNotAvailableError) {
    return new ConflictException({
      statusCode: 409,
      code: error.code,
      message: error.message,
    });
  }

  if (
    error instanceof ImmutableReservationError ||
    error instanceof InvalidReservationTransitionError ||
    error instanceof CancellationWindowExpiredError
  ) {
    return new UnprocessableEntityException({
      statusCode: 422,
      code: error.code,
      message: error.message,
    });
  }

  if (error instanceof InvalidSlotScheduleError) {
    return new BadRequestException({
      statusCode: 400,
      code: error.code,
      message: error.message,
    });
  }

  return new BadRequestException({
    statusCode: 400,
    code: error.code,
    message: error.message,
  });
}

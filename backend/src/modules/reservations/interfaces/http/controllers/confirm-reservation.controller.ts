import { Controller, Param, Patch } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../../../../infra/auth/current-user.decorator';
import { Roles } from '../../../../../infra/auth/roles.decorator';
import { ZodValidationPipe } from '../../../../../infra/http/pipes/zod-validation.pipe';
import { ConfirmReservationUseCase } from '../../../domain/reservation/application/use-cases/confirm-reservation.use-case';
import { reservationIdParamSchema } from '../dtos/reservation-id-param.dto';
import { mapDomainErrorToHttpException } from '../errors/domain-error-to-http.mapper';
import { ReservationPresenter } from '../presenters/reservation.presenter';

@ApiTags('Reservations')
@ApiBearerAuth()
@Controller('reservations')
export class ConfirmReservationController {
  constructor(
    private readonly confirmReservationUseCase: ConfirmReservationUseCase,
  ) {}

  @Patch(':id/confirm')
  @Roles('ADMIN', 'AGENT')
  @ApiOperation({ summary: 'Confirm a PENDING reservation (dispatches ReservationConfirmedEvent)' })
  @ApiParam({ name: 'id', description: 'Reservation UUID' })
  @ApiOkResponse({ description: 'Reservation confirmed' })
  @ApiForbiddenResponse({ description: 'Requires AGENT or ADMIN role' })
  @ApiNotFoundResponse({ description: 'Reservation not found' })
  @ApiConflictResponse({ description: 'Slot already occupied by another active reservation' })
  @ApiUnprocessableEntityResponse({ description: 'Invalid transition or immutable reservation' })
  async handle(
    @Param('id', new ZodValidationPipe(reservationIdParamSchema)) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const result = await this.confirmReservationUseCase.execute({
      reservationId: id,
      actorId: user.userId,
      actorRole: user.role,
    });

    if (result.isLeft()) {
      throw mapDomainErrorToHttpException(result.value);
    }

    return {
      reservation: ReservationPresenter.toHTTP(result.value.reservation),
    };
  }
}

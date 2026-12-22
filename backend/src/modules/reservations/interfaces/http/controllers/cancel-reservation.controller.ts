import { Controller, Delete, Param } from '@nestjs/common';
import {
  ApiBearerAuth,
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
import { CancelReservationUseCase } from '../../../domain/reservation/application/use-cases/cancel-reservation.use-case';
import { reservationIdParamSchema } from '../dtos/reservation-id-param.dto';
import { mapDomainErrorToHttpException } from '../errors/domain-error-to-http.mapper';
import { ReservationPresenter } from '../presenters/reservation.presenter';

@ApiTags('Reservations')
@ApiBearerAuth()
@Controller('reservations')
export class CancelReservationController {
  constructor(
    private readonly cancelReservationUseCase: CancelReservationUseCase,
  ) {}

  @Delete(':id')
  @Roles('ADMIN', 'AGENT')
  @ApiOperation({ summary: 'Cancel a PENDING or CONFIRMED reservation (requires >= 4h notice)' })
  @ApiParam({ name: 'id', description: 'Reservation UUID' })
  @ApiOkResponse({ description: 'Reservation cancelled' })
  @ApiForbiddenResponse({ description: 'Requires AGENT or ADMIN role' })
  @ApiNotFoundResponse({ description: 'Reservation not found' })
  @ApiUnprocessableEntityResponse({
    description: 'Cancellation window (< 4h) expired, invalid transition, or immutable reservation',
  })
  async handle(
    @Param('id', new ZodValidationPipe(reservationIdParamSchema)) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const result = await this.cancelReservationUseCase.execute({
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

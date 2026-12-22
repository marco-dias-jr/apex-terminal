import { Controller, Param, Patch } from '@nestjs/common';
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
import { CompleteReservationUseCase } from '../../../domain/reservation/application/use-cases/complete-reservation.use-case';
import { reservationIdParamSchema } from '../dtos/reservation-id-param.dto';
import { mapDomainErrorToHttpException } from '../errors/domain-error-to-http.mapper';
import { ReservationPresenter } from '../presenters/reservation.presenter';

@ApiTags('Reservations')
@ApiBearerAuth()
@Controller('reservations')
export class CompleteReservationController {
  constructor(
    private readonly completeReservationUseCase: CompleteReservationUseCase,
  ) {}

  @Patch(':id/complete')
  @Roles('ADMIN', 'AGENT')
  @ApiOperation({ summary: 'Complete a CHECKED_IN reservation (releases slot and locks immutability)' })
  @ApiParam({ name: 'id', description: 'Reservation UUID' })
  @ApiOkResponse({ description: 'Reservation completed' })
  @ApiForbiddenResponse({ description: 'Requires AGENT or ADMIN role' })
  @ApiNotFoundResponse({ description: 'Reservation not found' })
  @ApiUnprocessableEntityResponse({ description: 'Invalid transition or immutable reservation' })
  async handle(
    @Param('id', new ZodValidationPipe(reservationIdParamSchema)) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const result = await this.completeReservationUseCase.execute({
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

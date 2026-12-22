import { Controller, Get, Param } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ZodValidationPipe } from '../../../../../infra/http/pipes/zod-validation.pipe';
import { GetReservationByIdUseCase } from '../../../domain/reservation/application/use-cases/get-reservation-by-id.use-case';
import { reservationIdParamSchema } from '../dtos/reservation-id-param.dto';
import { mapDomainErrorToHttpException } from '../errors/domain-error-to-http.mapper';
import { ReservationPresenter } from '../presenters/reservation.presenter';

@ApiTags('Reservations')
@ApiBearerAuth()
@Controller('reservations')
export class GetReservationByIdController {
  constructor(
    private readonly getReservationByIdUseCase: GetReservationByIdUseCase,
  ) {}

  @Get(':id')
  @ApiOperation({ summary: 'Get full details of a single reservation' })
  @ApiParam({ name: 'id', description: 'Reservation UUID' })
  @ApiOkResponse({ description: 'Reservation details' })
  @ApiBadRequestResponse({ description: 'Invalid reservation UUID' })
  @ApiNotFoundResponse({ description: 'Reservation not found' })
  async handle(
    @Param('id', new ZodValidationPipe(reservationIdParamSchema)) id: string,
  ) {
    const result = await this.getReservationByIdUseCase.execute({
      reservationId: id,
    });

    if (result.isLeft()) {
      throw mapDomainErrorToHttpException(result.value);
    }

    return {
      reservation: ReservationPresenter.toDetailsHTTP(
        result.value.reservationDetails,
      ),
    };
  }
}

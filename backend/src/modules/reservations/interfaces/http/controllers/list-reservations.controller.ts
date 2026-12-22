import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { ZodValidationPipe } from '../../../../../infra/http/pipes/zod-validation.pipe';
import { ListReservationsUseCase } from '../../../domain/reservation/application/use-cases/list-reservations.use-case';
import { RESERVATION_STATUSES } from '../../../domain/reservation/enterprise/entities/reservation';
import {
  ListReservationsQuery,
  listReservationsQuerySchema,
} from '../dtos/list-reservations-query.dto';
import { ReservationPresenter } from '../presenters/reservation.presenter';

@ApiTags('Reservations')
@ApiBearerAuth()
@Controller('reservations')
export class ListReservationsController {
  constructor(
    private readonly listReservationsUseCase: ListReservationsUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List terminal reservations with optional filters and pagination' })
  @ApiQuery({ name: 'status', required: false, enum: RESERVATION_STATUSES })
  @ApiQuery({ name: 'date', required: false, example: '2026-12-25' })
  @ApiQuery({ name: 'slotId', required: false })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiOkResponse({ description: 'Paginated list of reservations' })
  @ApiBadRequestResponse({ description: 'Invalid query parameters' })
  async handle(
    @Query(new ZodValidationPipe(listReservationsQuerySchema))
    query: ListReservationsQuery,
  ) {
    const result = await this.listReservationsUseCase.execute(query);

    return {
      data: result.value.items.map(ReservationPresenter.toDetailsHTTP),
      meta: {
        total: result.value.total,
        page: result.value.page,
        limit: result.value.limit,
        totalPages: result.value.totalPages,
      },
    };
  }
}

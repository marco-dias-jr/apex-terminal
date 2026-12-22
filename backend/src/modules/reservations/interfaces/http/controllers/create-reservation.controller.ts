import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../../../../infra/auth/current-user.decorator';
import { Roles } from '../../../../../infra/auth/roles.decorator';
import { ZodValidationPipe } from '../../../../../infra/http/pipes/zod-validation.pipe';
import { CreateReservationUseCase } from '../../../domain/reservation/application/use-cases/create-reservation.use-case';
import {
  CreateReservationBody,
  createReservationBodySchema,
  CreateReservationSwaggerDto,
} from '../dtos/create-reservation.dto';
import { mapDomainErrorToHttpException } from '../errors/domain-error-to-http.mapper';
import { ReservationPresenter } from '../presenters/reservation.presenter';

@ApiTags('Reservations')
@ApiBearerAuth()
@Controller('reservations')
export class CreateReservationController {
  constructor(
    private readonly createReservationUseCase: CreateReservationUseCase,
  ) {}

  @Post()
  @Roles('ADMIN', 'AGENT')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new reservation (initial status: PENDING)' })
  @ApiBody({ type: CreateReservationSwaggerDto })
  @ApiCreatedResponse({ description: 'Reservation created in PENDING status' })
  @ApiBadRequestResponse({ description: 'Validation error or invalid slot schedule' })
  @ApiForbiddenResponse({ description: 'Requires AGENT or ADMIN role' })
  @ApiNotFoundResponse({ description: 'Slot not found or inactive' })
  @ApiConflictResponse({ description: 'Slot already occupied by CONFIRMED or CHECKED_IN reservation' })
  async handle(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createReservationBodySchema))
    body: CreateReservationBody,
  ) {
    const result = await this.createReservationUseCase.execute({
      actorId: user.userId,
      actorRole: user.role,
      slotId: body.slotId,
      scheduledAt: body.scheduledAt,
      passenger: body.passenger,
      notes: body.notes,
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

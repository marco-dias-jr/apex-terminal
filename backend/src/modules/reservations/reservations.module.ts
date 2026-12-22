import { Logger, Module, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { DomainEvents } from '../../core/events/domain-events';
import { PassengerRepository } from './domain/reservation/application/repositories/passenger.repository';
import { ReservationRepository } from './domain/reservation/application/repositories/reservation.repository';
import { SlotRepository } from './domain/reservation/application/repositories/slot.repository';
import { OnReservationConfirmedSubscriber } from './domain/reservation/application/subscribers/on-reservation-confirmed.subscriber';
import { CancelReservationUseCase } from './domain/reservation/application/use-cases/cancel-reservation.use-case';
import { CheckInReservationUseCase } from './domain/reservation/application/use-cases/check-in-reservation.use-case';
import { CompleteReservationUseCase } from './domain/reservation/application/use-cases/complete-reservation.use-case';
import { ConfirmReservationUseCase } from './domain/reservation/application/use-cases/confirm-reservation.use-case';
import { CreateReservationUseCase } from './domain/reservation/application/use-cases/create-reservation.use-case';
import { GetReservationByIdUseCase } from './domain/reservation/application/use-cases/get-reservation-by-id.use-case';
import { ListReservationsUseCase } from './domain/reservation/application/use-cases/list-reservations.use-case';
import { ListSlotsUseCase } from './domain/reservation/application/use-cases/list-slots.use-case';
import { PrismaPassengerRepository } from './infra/database/repositories/prisma-passenger.repository';
import { PrismaReservationRepository } from './infra/database/repositories/prisma-reservation.repository';
import { PrismaSlotRepository } from './infra/database/repositories/prisma-slot.repository';
import { CancelReservationController } from './interfaces/http/controllers/cancel-reservation.controller';
import { CheckInReservationController } from './interfaces/http/controllers/check-in-reservation.controller';
import { CompleteReservationController } from './interfaces/http/controllers/complete-reservation.controller';
import { ConfirmReservationController } from './interfaces/http/controllers/confirm-reservation.controller';
import { CreateReservationController } from './interfaces/http/controllers/create-reservation.controller';
import { GetReservationByIdController } from './interfaces/http/controllers/get-reservation-by-id.controller';
import { ListReservationsController } from './interfaces/http/controllers/list-reservations.controller';
import { ListSlotsController } from './interfaces/http/controllers/list-slots.controller';

@Module({
  controllers: [
    CreateReservationController,
    ListReservationsController,
    GetReservationByIdController,
    ConfirmReservationController,
    CheckInReservationController,
    CompleteReservationController,
    CancelReservationController,
    ListSlotsController,
  ],
  providers: [
    {
      provide: ReservationRepository,
      useClass: PrismaReservationRepository,
    },
    {
      provide: SlotRepository,
      useClass: PrismaSlotRepository,
    },
    {
      provide: PassengerRepository,
      useClass: PrismaPassengerRepository,
    },
    // Factory providers keep application use cases 100% free of NestJS decorators/imports.
    {
      provide: CreateReservationUseCase,
      useFactory: (
        reservationRepo: ReservationRepository,
        slotRepo: SlotRepository,
        passengerRepo: PassengerRepository,
      ) => new CreateReservationUseCase(reservationRepo, slotRepo, passengerRepo),
      inject: [ReservationRepository, SlotRepository, PassengerRepository],
    },
    {
      provide: ListReservationsUseCase,
      useFactory: (reservationRepo: ReservationRepository) =>
        new ListReservationsUseCase(reservationRepo),
      inject: [ReservationRepository],
    },
    {
      provide: GetReservationByIdUseCase,
      useFactory: (reservationRepo: ReservationRepository) =>
        new GetReservationByIdUseCase(reservationRepo),
      inject: [ReservationRepository],
    },
    {
      provide: ConfirmReservationUseCase,
      useFactory: (reservationRepo: ReservationRepository) =>
        new ConfirmReservationUseCase(reservationRepo),
      inject: [ReservationRepository],
    },
    {
      provide: CheckInReservationUseCase,
      useFactory: (reservationRepo: ReservationRepository) =>
        new CheckInReservationUseCase(reservationRepo),
      inject: [ReservationRepository],
    },
    {
      provide: CompleteReservationUseCase,
      useFactory: (reservationRepo: ReservationRepository) =>
        new CompleteReservationUseCase(reservationRepo),
      inject: [ReservationRepository],
    },
    {
      provide: CancelReservationUseCase,
      useFactory: (reservationRepo: ReservationRepository) =>
        new CancelReservationUseCase(reservationRepo),
      inject: [ReservationRepository],
    },
    {
      provide: ListSlotsUseCase,
      useFactory: (slotRepo: SlotRepository) => new ListSlotsUseCase(slotRepo),
      inject: [SlotRepository],
    },
  ],
})
export class ReservationsModule implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OnReservationConfirmedSubscriber.name);

  onModuleInit(): void {
    DomainEvents.clearHandlers();
    new OnReservationConfirmedSubscriber({
      log: (message: string) => this.logger.log(message),
    });
  }

  onModuleDestroy(): void {
    DomainEvents.clearHandlers();
    DomainEvents.clearMarkedAggregates();
  }
}

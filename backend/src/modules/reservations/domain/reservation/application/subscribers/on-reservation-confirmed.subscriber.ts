import { DomainEvents } from '../../../../../../core/events/domain-events';
import { EventHandler } from '../../../../../../core/events/event-handler';
import { ReservationConfirmedEvent } from '../../enterprise/events/reservation-confirmed.event';

export interface DomainEventLogger {
  log(message: string): void;
}

export class OnReservationConfirmedSubscriber implements EventHandler {
  constructor(private readonly logger: DomainEventLogger = console) {
    this.setupSubscriptions();
  }

  setupSubscriptions(): void {
    DomainEvents.register(
      this.handleReservationConfirmed.bind(this),
      ReservationConfirmedEvent.name,
    );
  }

  private handleReservationConfirmed(event: ReservationConfirmedEvent): void {
    const { reservation, confirmedByUserId, occurredAt } = event;

    this.logger.log(
      JSON.stringify({
        event: ReservationConfirmedEvent.name,
        reservationId: reservation.id.toString(),
        slotId: reservation.slotId.toString(),
        passengerId: reservation.passengerId.toString(),
        scheduledAt: reservation.scheduledAt.toISOString(),
        confirmedByUserId,
        occurredAt: occurredAt.toISOString(),
      }),
    );
  }
}

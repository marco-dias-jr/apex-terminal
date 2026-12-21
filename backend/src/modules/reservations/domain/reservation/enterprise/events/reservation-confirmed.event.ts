import { UniqueEntityID } from '../../../../../../core/entities/unique-entity-id';
import { DomainEvent } from '../../../../../../core/events/domain-event';
import type { Reservation } from '../entities/reservation';

export class ReservationConfirmedEvent implements DomainEvent {
  public readonly occurredAt: Date;
  public readonly reservation: Reservation;
  public readonly confirmedByUserId: string;

  constructor(
    reservation: Reservation,
    confirmedByUserId: string,
    occurredAt: Date = new Date(),
  ) {
    this.reservation = reservation;
    this.confirmedByUserId = confirmedByUserId;
    this.occurredAt = occurredAt;
  }

  getAggregateId(): UniqueEntityID {
    return this.reservation.id;
  }
}

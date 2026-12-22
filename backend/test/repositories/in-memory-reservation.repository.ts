import { DomainEvents } from '../../src/core/events/domain-events';
import { SlotNotAvailableError } from '../../src/modules/reservations/domain/reservation/application/errors/slot-not-available.error';
import {
  ListReservationsFilter,
  PaginatedReservationsResult,
  ReservationRepository,
} from '../../src/modules/reservations/domain/reservation/application/repositories/reservation.repository';
import { Reservation } from '../../src/modules/reservations/domain/reservation/enterprise/entities/reservation';
import { ReservationDetails } from '../../src/modules/reservations/domain/reservation/enterprise/entities/reservation-details';
import { InMemoryPassengerRepository } from './in-memory-passenger.repository';
import { InMemorySlotRepository } from './in-memory-slot.repository';

export class InMemoryReservationRepository extends ReservationRepository {
  public items: Reservation[] = [];
  public simulateRaceConditionOnSave = false;

  constructor(
    private readonly slotRepository?: InMemorySlotRepository,
    private readonly passengerRepository?: InMemoryPassengerRepository,
  ) {
    super();
  }

  async findById(id: string): Promise<Reservation | null> {
    return this.items.find((item) => item.id.toString() === id) ?? null;
  }

  async findDetailsById(id: string): Promise<ReservationDetails | null> {
    const reservation = await this.findById(id);
    if (!reservation || !this.slotRepository || !this.passengerRepository) {
      return null;
    }

    const slot = await this.slotRepository.findById(
      reservation.slotId.toString(),
    );
    const passenger = await this.passengerRepository.findById(
      reservation.passengerId.toString(),
    );

    if (!slot || !passenger) {
      return null;
    }

    return { reservation, slot, passenger };
  }

  async findManyWithDetails(
    filter: ListReservationsFilter,
  ): Promise<PaginatedReservationsResult> {
    let filtered = [...this.items];

    if (filter.status) {
      filtered = filtered.filter((item) => item.status === filter.status);
    }

    if (filter.slotId) {
      filtered = filtered.filter(
        (item) => item.slotId.toString() === filter.slotId,
      );
    }

    if (filter.date) {
      filtered = filtered.filter((item) =>
        item.scheduledAt.toISOString().startsWith(filter.date!),
      );
    }

    filtered.sort(
      (a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime(),
    );

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / filter.limit));
    const offset = (filter.page - 1) * filter.limit;
    const slice = filtered.slice(offset, offset + filter.limit);

    const items: ReservationDetails[] = [];
    for (const reservation of slice) {
      const details = await this.findDetailsById(reservation.id.toString());
      if (details) {
        items.push(details);
      }
    }

    return {
      items,
      total,
      page: filter.page,
      limit: filter.limit,
      totalPages,
    };
  }

  async existsActiveBySlotAndDate(
    slotId: string,
    scheduledAt: Date,
    excludeReservationId?: string,
  ): Promise<boolean> {
    return this.items.some(
      (item) =>
        item.slotId.toString() === slotId &&
        item.scheduledAt.getTime() === scheduledAt.getTime() &&
        item.occupiesSlot() &&
        item.id.toString() !== excludeReservationId,
    );
  }

  async create(reservation: Reservation): Promise<void> {
    this.items.push(reservation);
    DomainEvents.dispatchEventsForAggregate(reservation.id);
  }

  async save(reservation: Reservation): Promise<void> {
    if (this.simulateRaceConditionOnSave) {
      throw new SlotNotAvailableError(
        reservation.slotId.toString(),
        reservation.scheduledAt,
      );
    }

    const index = this.items.findIndex((item) => item.id.equals(reservation.id));
    if (index >= 0) {
      this.items[index] = reservation;
    }
    DomainEvents.dispatchEventsForAggregate(reservation.id);
  }
}

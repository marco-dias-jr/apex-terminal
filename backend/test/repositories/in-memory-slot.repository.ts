import { SlotRepository } from '../../src/modules/reservations/domain/reservation/application/repositories/slot.repository';
import { Slot } from '../../src/modules/reservations/domain/reservation/enterprise/entities/slot';

export class InMemorySlotRepository extends SlotRepository {
  public items: Slot[] = [];

  async findById(id: string): Promise<Slot | null> {
    return this.items.find((slot) => slot.id.toString() === id) ?? null;
  }

  async findAllActive(): Promise<Slot[]> {
    return this.items.filter((slot) => slot.isActive);
  }
}

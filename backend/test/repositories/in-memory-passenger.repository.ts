import { PassengerRepository } from '../../src/modules/reservations/domain/reservation/application/repositories/passenger.repository';
import { Passenger } from '../../src/modules/reservations/domain/reservation/enterprise/entities/passenger';

export class InMemoryPassengerRepository extends PassengerRepository {
  public items: Passenger[] = [];

  async findById(id: string): Promise<Passenger | null> {
    return this.items.find((p) => p.id.toString() === id) ?? null;
  }

  async upsertByDocument(passenger: Passenger): Promise<Passenger> {
    const normalized = Passenger.normalizeDocument(passenger.document);
    const existingIndex = this.items.findIndex(
      (p) => p.document === normalized,
    );

    if (existingIndex >= 0) {
      const existing = this.items[existingIndex];
      const updated = Passenger.create(
        {
          name: passenger.name,
          email: passenger.email,
          document: existing.document,
          category: passenger.category,
          createdAt: existing.createdAt,
        },
        existing.id,
      );
      this.items[existingIndex] = updated;
      return updated;
    }

    this.items.push(passenger);
    return passenger;
  }
}

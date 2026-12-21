import { Slot } from '../../enterprise/entities/slot';

export abstract class SlotRepository {
  abstract findById(id: string): Promise<Slot | null>;
  abstract findAllActive(): Promise<Slot[]>;
}

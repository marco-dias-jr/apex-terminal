import { Either, right } from '../../../../../../core/either';
import { Slot } from '../../enterprise/entities/slot';
import { SlotRepository } from '../repositories/slot.repository';

export type ListSlotsUseCaseResponse = Either<never, { slots: Slot[] }>;

export class ListSlotsUseCase {
  constructor(private readonly slotRepository: SlotRepository) {}

  async execute(): Promise<ListSlotsUseCaseResponse> {
    const slots = await this.slotRepository.findAllActive();
    return right({ slots });
  }
}

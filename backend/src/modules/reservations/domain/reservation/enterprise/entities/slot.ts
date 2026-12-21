import { Entity } from '../../../../../../core/entities/entity';
import { UniqueEntityID } from '../../../../../../core/entities/unique-entity-id';

export const SLOT_TYPES = [
  'VIP_LOUNGE',
  'GATE',
  'HANGAR',
  'GROUND_SERVICE',
] as const;

export type SlotType = (typeof SLOT_TYPES)[number];

export interface SlotProps {
  code: string;
  name: string;
  type: SlotType;
  capacity: number;
  isActive: boolean;
  createdAt: Date;
}

export interface CreateSlotInput {
  code: string;
  name: string;
  type: SlotType;
  capacity: number;
  isActive?: boolean;
  createdAt?: Date;
}

export class Slot extends Entity<SlotProps> {
  get code(): string {
    return this.props.code;
  }

  get name(): string {
    return this.props.name;
  }

  get type(): SlotType {
    return this.props.type;
  }

  get capacity(): number {
    return this.props.capacity;
  }

  get isActive(): boolean {
    return this.props.isActive;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  isAvailableForBooking(): boolean {
    return this.props.isActive;
  }

  static create(input: CreateSlotInput, id?: UniqueEntityID): Slot {
    if (input.capacity <= 0 || !Number.isInteger(input.capacity)) {
      throw new Error('Slot capacity must be a positive integer.');
    }

    return new Slot(
      {
        code: input.code.trim().toUpperCase(),
        name: input.name.trim(),
        type: input.type,
        capacity: input.capacity,
        isActive: input.isActive ?? true,
        createdAt: input.createdAt ?? new Date(),
      },
      id,
    );
  }
}

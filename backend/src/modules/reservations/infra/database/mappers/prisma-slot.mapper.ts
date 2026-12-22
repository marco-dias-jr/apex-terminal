import { Prisma, Slot as PrismaSlot } from '@prisma/client';
import { UniqueEntityID } from '../../../../../core/entities/unique-entity-id';
import {
  Slot,
  SlotType,
} from '../../../domain/reservation/enterprise/entities/slot';

export class PrismaSlotMapper {
  static toDomain(raw: PrismaSlot): Slot {
    return Slot.create(
      {
        code: raw.code,
        name: raw.name,
        type: raw.type as SlotType,
        capacity: raw.capacity,
        isActive: raw.isActive,
        createdAt: raw.createdAt,
      },
      new UniqueEntityID(raw.id),
    );
  }

  static toPrisma(slot: Slot): Prisma.SlotUncheckedCreateInput {
    return {
      id: slot.id.toString(),
      code: slot.code,
      name: slot.name,
      type: slot.type,
      capacity: slot.capacity,
      isActive: slot.isActive,
      createdAt: slot.createdAt,
    };
  }
}

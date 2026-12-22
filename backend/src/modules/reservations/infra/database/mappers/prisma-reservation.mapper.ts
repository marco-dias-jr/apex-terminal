import {
  Passenger as PrismaPassenger,
  Prisma,
  Reservation as PrismaReservation,
  Slot as PrismaSlot,
} from '@prisma/client';
import { UniqueEntityID } from '../../../../../core/entities/unique-entity-id';
import {
  Reservation,
  ReservationStatus,
} from '../../../domain/reservation/enterprise/entities/reservation';
import { ReservationDetails } from '../../../domain/reservation/enterprise/entities/reservation-details';
import { PrismaPassengerMapper } from './prisma-passenger.mapper';
import { PrismaSlotMapper } from './prisma-slot.mapper';

export type PrismaReservationWithRelations = PrismaReservation & {
  slot: PrismaSlot;
  passenger: PrismaPassenger;
};

export class PrismaReservationMapper {
  static toDomain(raw: PrismaReservation): Reservation {
    return Reservation.reconstitute(
      {
        slotId: new UniqueEntityID(raw.slotId),
        passengerId: new UniqueEntityID(raw.passengerId),
        createdById: new UniqueEntityID(raw.createdById),
        scheduledAt: raw.scheduledAt,
        status: raw.status as ReservationStatus,
        notes: raw.notes,
        confirmedAt: raw.confirmedAt,
        checkedInAt: raw.checkedInAt,
        completedAt: raw.completedAt,
        cancelledAt: raw.cancelledAt,
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
      },
      new UniqueEntityID(raw.id),
    );
  }

  static toDetailsDomain(raw: PrismaReservationWithRelations): ReservationDetails {
    return {
      reservation: PrismaReservationMapper.toDomain(raw),
      slot: PrismaSlotMapper.toDomain(raw.slot),
      passenger: PrismaPassengerMapper.toDomain(raw.passenger),
    };
  }

  static toPrisma(
    reservation: Reservation,
  ): Prisma.ReservationUncheckedCreateInput {
    return {
      id: reservation.id.toString(),
      slotId: reservation.slotId.toString(),
      passengerId: reservation.passengerId.toString(),
      createdById: reservation.createdById.toString(),
      scheduledAt: reservation.scheduledAt,
      status: reservation.status,
      notes: reservation.notes,
      confirmedAt: reservation.confirmedAt,
      checkedInAt: reservation.checkedInAt,
      completedAt: reservation.completedAt,
      cancelledAt: reservation.cancelledAt,
      createdAt: reservation.createdAt,
      updatedAt: reservation.updatedAt,
    };
  }
}

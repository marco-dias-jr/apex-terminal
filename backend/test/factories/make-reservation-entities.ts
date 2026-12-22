import { UniqueEntityID } from '../../src/core/entities/unique-entity-id';
import {
  CreatePassengerInput,
  Passenger,
} from '../../src/modules/reservations/domain/reservation/enterprise/entities/passenger';
import {
  Reservation,
  ReservationProps,
} from '../../src/modules/reservations/domain/reservation/enterprise/entities/reservation';
import {
  CreateSlotInput,
  Slot,
} from '../../src/modules/reservations/domain/reservation/enterprise/entities/slot';

export function makeSlot(
  override: Partial<CreateSlotInput> = {},
  id?: UniqueEntityID,
): Slot {
  return Slot.create(
    {
      code: 'VIP-01',
      name: 'Sala VIP Dom Pérignon',
      type: 'VIP_LOUNGE',
      capacity: 12,
      isActive: true,
      ...override,
    },
    id,
  );
}

export function makePassenger(
  override: Partial<CreatePassengerInput> = {},
  id?: UniqueEntityID,
): Passenger {
  return Passenger.create(
    {
      name: 'Helena Monteiro',
      email: 'helena@vip.com',
      document: 'PASS-998877',
      category: 'VIP',
      ...override,
    },
    id,
  );
}

export function makeReservation(
  override: Partial<ReservationProps> = {},
  id: UniqueEntityID = new UniqueEntityID(),
): Reservation {
  const now = new Date('2026-12-22T10:00:00.000Z');
  const status = override.status ?? 'PENDING';

  return Reservation.reconstitute(
    {
      slotId: new UniqueEntityID('slot-default'),
      passengerId: new UniqueEntityID('passenger-default'),
      createdById: new UniqueEntityID('agent-default'),
      scheduledAt: new Date('2026-12-24T14:00:00.000Z'),
      status,
      notes: null,
      confirmedAt: status === 'CONFIRMED' || status === 'CHECKED_IN' || status === 'COMPLETED' ? now : null,
      checkedInAt: status === 'CHECKED_IN' || status === 'COMPLETED' ? now : null,
      completedAt: status === 'COMPLETED' ? now : null,
      cancelledAt: status === 'CANCELLED' ? now : null,
      createdAt: now,
      updatedAt: now,
      ...override,
    },
    id,
  );
}

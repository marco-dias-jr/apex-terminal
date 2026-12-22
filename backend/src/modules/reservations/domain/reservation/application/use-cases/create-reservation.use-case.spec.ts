import {
  makeReservation,
  makeSlot,
} from '../../../../../../../test/factories/make-reservation-entities';
import { InMemoryPassengerRepository } from '../../../../../../../test/repositories/in-memory-passenger.repository';
import { InMemoryReservationRepository } from '../../../../../../../test/repositories/in-memory-reservation.repository';
import { InMemorySlotRepository } from '../../../../../../../test/repositories/in-memory-slot.repository';
import { InsufficientPermissionError } from '../errors/insufficient-permission.error';
import { InvalidSlotScheduleError } from '../errors/invalid-slot-schedule.error';
import { SlotNotAvailableError } from '../errors/slot-not-available.error';
import { SlotNotFoundError } from '../errors/slot-not-found.error';
import { CreateReservationUseCase } from './create-reservation.use-case';

describe('CreateReservationUseCase', () => {
  let slotRepository: InMemorySlotRepository;
  let passengerRepository: InMemoryPassengerRepository;
  let reservationRepository: InMemoryReservationRepository;
  let sut: CreateReservationUseCase;

  const baseNow = new Date('2026-12-22T10:00:00.000Z');

  beforeEach(() => {
    slotRepository = new InMemorySlotRepository();
    passengerRepository = new InMemoryPassengerRepository();
    reservationRepository = new InMemoryReservationRepository(
      slotRepository,
      passengerRepository,
    );
    sut = new CreateReservationUseCase(
      reservationRepository,
      slotRepository,
      passengerRepository,
    );
  });

  it('should create a PENDING reservation and register a new passenger when authorized as AGENT', async () => {
    const slot = makeSlot({ code: 'VIP-01' });
    slotRepository.items.push(slot);

    const result = await sut.execute({
      actorId: 'agent-1',
      actorRole: 'AGENT',
      slotId: slot.id.toString(),
      scheduledAt: new Date('2026-12-23T14:00:00.000Z'),
      passenger: {
        name: 'Carlos Eduardo',
        email: 'carlos@aviation.com',
        document: 'br-112233',
        category: 'VIP',
      },
      notes: 'Gulfstream G650 arrival',
      now: baseNow,
    });

    expect(result.isRight()).toBe(true);
    if (result.isRight()) {
      expect(result.value.reservationDetails.reservation.status).toBe(
        'PENDING',
      );
      expect(result.value.reservationDetails.passenger.document).toBe(
        'BR-112233',
      );
    }
    expect(reservationRepository.items).toHaveLength(1);
    expect(passengerRepository.items).toHaveLength(1);
  });

  it('should reject reservation creation when actor has VIEWER role', async () => {
    const slot = makeSlot();
    slotRepository.items.push(slot);

    const result = await sut.execute({
      actorId: 'viewer-1',
      actorRole: 'VIEWER',
      slotId: slot.id.toString(),
      scheduledAt: new Date('2026-12-23T14:00:00.000Z'),
      passenger: {
        name: 'Carlos Eduardo',
        email: 'carlos@aviation.com',
        document: 'BR-112233',
        category: 'VIP',
      },
      now: baseNow,
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(InsufficientPermissionError);
    expect(reservationRepository.items).toHaveLength(0);
  });

  it('should prevent creating a dead-on-arrival PENDING reservation when slot is already CONFIRMED or CHECKED_IN', async () => {
    const slot = makeSlot();
    slotRepository.items.push(slot);

    const scheduledAt = new Date('2026-12-23T15:30:00.000Z');
    reservationRepository.items.push(
      makeReservation({
        slotId: slot.id,
        scheduledAt,
        status: 'CHECKED_IN',
      }),
    );

    const result = await sut.execute({
      actorId: 'agent-1',
      actorRole: 'AGENT',
      slotId: slot.id.toString(),
      scheduledAt,
      passenger: {
        name: 'Marina Silva',
        email: 'marina@crew.aero',
        document: 'CR-778899',
        category: 'CREW',
      },
      now: baseNow,
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(SlotNotAvailableError);
    expect(passengerRepository.items).toHaveLength(0);
  });

  it('should allow multiple PENDING reservations competing for the same unconfirmed slot', async () => {
    const slot = makeSlot();
    slotRepository.items.push(slot);

    const scheduledAt = new Date('2026-12-23T16:00:00.000Z');

    const first = await sut.execute({
      actorId: 'agent-1',
      actorRole: 'AGENT',
      slotId: slot.id.toString(),
      scheduledAt,
      passenger: {
        name: 'Passenger One',
        email: 'one@vip.com',
        document: 'DOC-001',
        category: 'VIP',
      },
      now: baseNow,
    });

    const second = await sut.execute({
      actorId: 'agent-1',
      actorRole: 'AGENT',
      slotId: slot.id.toString(),
      scheduledAt,
      passenger: {
        name: 'Passenger Two',
        email: 'two@vip.com',
        document: 'DOC-002',
        category: 'VIP',
      },
      now: baseNow,
    });

    expect(first.isRight()).toBe(true);
    expect(second.isRight()).toBe(true);
    expect(reservationRepository.items).toHaveLength(2);
  });

  it('should reject invalid schedule granularity without creating an orphan passenger record', async () => {
    const slot = makeSlot();
    slotRepository.items.push(slot);

    const result = await sut.execute({
      actorId: 'admin-1',
      actorRole: 'ADMIN',
      slotId: slot.id.toString(),
      scheduledAt: new Date('2026-12-23T16:12:00.000Z'),
      passenger: {
        name: 'Passenger Invalid Time',
        email: 'invalid@vip.com',
        document: 'DOC-999',
        category: 'VIP',
      },
      now: baseNow,
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(InvalidSlotScheduleError);
    expect(passengerRepository.items).toHaveLength(0);
  });

  it('should reject booking when slot does not exist or is inactive', async () => {
    const inactiveSlot = makeSlot({ isActive: false });
    slotRepository.items.push(inactiveSlot);

    const result = await sut.execute({
      actorId: 'admin-1',
      actorRole: 'ADMIN',
      slotId: inactiveSlot.id.toString(),
      scheduledAt: new Date('2026-12-23T16:00:00.000Z'),
      passenger: {
        name: 'Passenger One',
        email: 'one@vip.com',
        document: 'DOC-001',
        category: 'VIP',
      },
      now: baseNow,
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(SlotNotFoundError);
  });
});

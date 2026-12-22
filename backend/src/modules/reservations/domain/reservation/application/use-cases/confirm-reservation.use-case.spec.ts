import { DomainEvents } from '../../../../../../core/events/domain-events';
import {
  makePassenger,
  makeReservation,
  makeSlot,
} from '../../../../../../../test/factories/make-reservation-entities';
import { InMemoryPassengerRepository } from '../../../../../../../test/repositories/in-memory-passenger.repository';
import { InMemoryReservationRepository } from '../../../../../../../test/repositories/in-memory-reservation.repository';
import { InMemorySlotRepository } from '../../../../../../../test/repositories/in-memory-slot.repository';
import { ImmutableReservationError } from '../errors/immutable-reservation.error';
import { InsufficientPermissionError } from '../errors/insufficient-permission.error';
import { SlotNotAvailableError } from '../errors/slot-not-available.error';
import { OnReservationConfirmedSubscriber } from '../subscribers/on-reservation-confirmed.subscriber';
import { ConfirmReservationUseCase } from './confirm-reservation.use-case';

describe('ConfirmReservationUseCase & OnReservationConfirmedSubscriber', () => {
  let slotRepository: InMemorySlotRepository;
  let passengerRepository: InMemoryPassengerRepository;
  let reservationRepository: InMemoryReservationRepository;
  let sut: ConfirmReservationUseCase;
  let loggedEvents: string[];

  beforeEach(() => {
    DomainEvents.clearHandlers();
    DomainEvents.clearMarkedAggregates();

    loggedEvents = [];
    new OnReservationConfirmedSubscriber({
      log: (msg: string) => loggedEvents.push(msg),
    });

    slotRepository = new InMemorySlotRepository();
    passengerRepository = new InMemoryPassengerRepository();
    reservationRepository = new InMemoryReservationRepository(
      slotRepository,
      passengerRepository,
    );
    sut = new ConfirmReservationUseCase(reservationRepository);
  });

  it('should confirm a PENDING reservation and dispatch ReservationConfirmedEvent when executed by AGENT or ADMIN', async () => {
    const slot = makeSlot();
    const passenger = makePassenger();
    const reservation = makeReservation({
      slotId: slot.id,
      passengerId: passenger.id,
      status: 'PENDING',
    });
    reservationRepository.items.push(reservation);

    const result = await sut.execute({
      reservationId: reservation.id.toString(),
      actorId: 'agent-42',
      actorRole: 'AGENT',
    });

    expect(result.isRight()).toBe(true);
    expect(reservation.status).toBe('CONFIRMED');
    expect(loggedEvents).toHaveLength(1);

    const payload = JSON.parse(loggedEvents[0]);
    expect(payload).toMatchObject({
      event: 'ReservationConfirmedEvent',
      reservationId: reservation.id.toString(),
      slotId: slot.id.toString(),
      confirmedByUserId: 'agent-42',
    });
  });

  it('should reject confirmation with SlotNotAvailableError when another reservation is already CONFIRMED or CHECKED_IN on the same slot and schedule', async () => {
    const slot = makeSlot();
    const scheduledAt = new Date('2026-12-24T10:00:00.000Z');

    const activeReservation = makeReservation({
      slotId: slot.id,
      scheduledAt,
      status: 'CONFIRMED',
    });
    const competingPending = makeReservation({
      slotId: slot.id,
      scheduledAt,
      status: 'PENDING',
    });

    reservationRepository.items.push(activeReservation, competingPending);

    const result = await sut.execute({
      reservationId: competingPending.id.toString(),
      actorId: 'admin-1',
      actorRole: 'ADMIN',
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(SlotNotAvailableError);
    expect(competingPending.status).toBe('PENDING');
    expect(loggedEvents).toHaveLength(0);
  });

  it('should allow confirming a new reservation on a slot after a previous reservation on that slot was CANCELLED or COMPLETED', async () => {
    const slot = makeSlot();
    const scheduledAt = new Date('2026-12-24T11:00:00.000Z');

    reservationRepository.items.push(
      makeReservation({ slotId: slot.id, scheduledAt, status: 'CANCELLED' }),
      makeReservation({ slotId: slot.id, scheduledAt, status: 'COMPLETED' }),
    );

    const freshPending = makeReservation({
      slotId: slot.id,
      scheduledAt,
      status: 'PENDING',
    });
    reservationRepository.items.push(freshPending);

    const result = await sut.execute({
      reservationId: freshPending.id.toString(),
      actorId: 'agent-1',
      actorRole: 'AGENT',
    });

    expect(result.isRight()).toBe(true);
    expect(freshPending.status).toBe('CONFIRMED');
  });

  it('should translate a persistence-layer concurrency conflict into SlotNotAvailableError without dispatching phantom domain events', async () => {
    const reservation = makeReservation({ status: 'PENDING' });
    reservationRepository.items.push(reservation);
    reservationRepository.simulateRaceConditionOnSave = true;

    const result = await sut.execute({
      reservationId: reservation.id.toString(),
      actorId: 'agent-1',
      actorRole: 'AGENT',
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(SlotNotAvailableError);
    expect(loggedEvents).toHaveLength(0);
  });

  it('should reject confirmation when actor has VIEWER role', async () => {
    const reservation = makeReservation({ status: 'PENDING' });
    reservationRepository.items.push(reservation);

    const result = await sut.execute({
      reservationId: reservation.id.toString(),
      actorId: 'viewer-1',
      actorRole: 'VIEWER',
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(InsufficientPermissionError);
    expect(reservation.status).toBe('PENDING');
  });

  it('should reject confirmation of an immutable CANCELLED reservation', async () => {
    const reservation = makeReservation({ status: 'CANCELLED' });
    reservationRepository.items.push(reservation);

    const result = await sut.execute({
      reservationId: reservation.id.toString(),
      actorId: 'admin-1',
      actorRole: 'ADMIN',
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ImmutableReservationError);
  });
});

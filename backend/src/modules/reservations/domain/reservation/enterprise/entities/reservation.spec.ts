import { UniqueEntityID } from '../../../../../../core/entities/unique-entity-id';
import { DomainEvents } from '../../../../../../core/events/domain-events';
import { CancellationWindowExpiredError } from '../../application/errors/cancellation-window-expired.error';
import { ImmutableReservationError } from '../../application/errors/immutable-reservation.error';
import { InvalidReservationTransitionError } from '../../application/errors/invalid-reservation-transition.error';
import { InvalidSlotScheduleError } from '../../application/errors/invalid-slot-schedule.error';
import { ReservationConfirmedEvent } from '../events/reservation-confirmed.event';
import { Reservation } from './reservation';

describe('Reservation Aggregate Root', () => {
  const baseNow = new Date('2026-12-22T10:00:00.000Z');

  beforeEach(() => {
    DomainEvents.clearHandlers();
    DomainEvents.clearMarkedAggregates();
  });

  it('should create a reservation with initial status PENDING when aligned to a 30-minute block in the future', () => {
    const result = Reservation.create({
      slotId: new UniqueEntityID('slot-vip-1'),
      passengerId: new UniqueEntityID('passenger-1'),
      createdById: new UniqueEntityID('agent-1'),
      scheduledAt: new Date('2026-12-22T14:30:00.000Z'),
      notes: '  Champagne service requested  ',
      now: baseNow,
    });

    expect(result.isRight()).toBe(true);
    if (result.isRight()) {
      expect(result.value.status).toBe('PENDING');
      expect(result.value.notes).toBe('Champagne service requested');
      expect(result.value.occupiesSlot()).toBe(false);
    }
  });

  it('should reject schedule timestamps that do not respect closed 30-minute slot boundaries', () => {
    const nonAlignedMinute = Reservation.create({
      slotId: new UniqueEntityID('slot-1'),
      passengerId: new UniqueEntityID('passenger-1'),
      createdById: new UniqueEntityID('agent-1'),
      scheduledAt: new Date('2026-12-22T14:15:00.000Z'),
      now: baseNow,
    });

    const nonZeroSeconds = Reservation.create({
      slotId: new UniqueEntityID('slot-1'),
      passengerId: new UniqueEntityID('passenger-1'),
      createdById: new UniqueEntityID('agent-1'),
      scheduledAt: new Date('2026-12-22T14:00:05.000Z'),
      now: baseNow,
    });

    expect(nonAlignedMinute.isLeft()).toBe(true);
    expect(nonAlignedMinute.value).toBeInstanceOf(InvalidSlotScheduleError);

    expect(nonZeroSeconds.isLeft()).toBe(true);
    expect(nonZeroSeconds.value).toBeInstanceOf(InvalidSlotScheduleError);
  });

  it('should reject creating a reservation scheduled in the past', () => {
    const result = Reservation.create({
      slotId: new UniqueEntityID('slot-1'),
      passengerId: new UniqueEntityID('passenger-1'),
      createdById: new UniqueEntityID('agent-1'),
      scheduledAt: new Date('2026-12-22T09:30:00.000Z'),
      now: baseNow,
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(InvalidSlotScheduleError);
  });

  it('should transition through the full happy-path lifecycle PENDING -> CONFIRMED -> CHECKED_IN -> COMPLETED', () => {
    const created = Reservation.create({
      slotId: new UniqueEntityID('slot-1'),
      passengerId: new UniqueEntityID('passenger-1'),
      createdById: new UniqueEntityID('agent-1'),
      scheduledAt: new Date('2026-12-23T14:00:00.000Z'),
      now: baseNow,
    });

    expect(created.isRight()).toBe(true);
    if (created.isLeft()) return;

    const reservation = created.value;

    const confirmResult = reservation.confirm('agent-1', baseNow);
    expect(confirmResult.isRight()).toBe(true);
    expect(reservation.status).toBe('CONFIRMED');
    expect(reservation.occupiesSlot()).toBe(true);
    expect(reservation.domainEvents).toHaveLength(1);
    expect(reservation.domainEvents[0]).toBeInstanceOf(
      ReservationConfirmedEvent,
    );

    const checkInResult = reservation.checkIn(
      new Date('2026-12-23T13:50:00.000Z'),
    );
    expect(checkInResult.isRight()).toBe(true);
    expect(reservation.status).toBe('CHECKED_IN');
    expect(reservation.occupiesSlot()).toBe(true);

    const completeResult = reservation.complete(
      new Date('2026-12-23T15:00:00.000Z'),
    );
    expect(completeResult.isRight()).toBe(true);
    expect(reservation.status).toBe('COMPLETED');
    expect(reservation.occupiesSlot()).toBe(false);
    expect(reservation.isImmutable()).toBe(true);
  });

  it('should reject invalid state transitions such as PENDING -> CHECKED_IN or CHECKED_IN -> CANCELLED', () => {
    const created = Reservation.create({
      slotId: new UniqueEntityID('slot-1'),
      passengerId: new UniqueEntityID('passenger-1'),
      createdById: new UniqueEntityID('agent-1'),
      scheduledAt: new Date('2026-12-23T14:00:00.000Z'),
      now: baseNow,
    });
    if (created.isLeft()) throw created.value;

    const reservation = created.value;

    const prematureCheckIn = reservation.checkIn(baseNow);
    expect(prematureCheckIn.isLeft()).toBe(true);
    expect(prematureCheckIn.value).toBeInstanceOf(
      InvalidReservationTransitionError,
    );

    reservation.confirm('agent-1', baseNow);
    reservation.checkIn(new Date('2026-12-23T08:00:00.000Z'));

    const cancelAfterCheckIn = reservation.cancel(
      new Date('2026-12-23T08:30:00.000Z'),
    );
    expect(cancelAfterCheckIn.isLeft()).toBe(true);
    expect(cancelAfterCheckIn.value).toBeInstanceOf(
      InvalidReservationTransitionError,
    );
  });

  it('should allow cancellation at exactly 4 hours before scheduled time and reject at 3 hours 59 minutes', () => {
    const scheduledAt = new Date('2026-12-23T14:00:00.000Z');

    const resAllowed = Reservation.create({
      slotId: new UniqueEntityID('slot-1'),
      passengerId: new UniqueEntityID('passenger-1'),
      createdById: new UniqueEntityID('agent-1'),
      scheduledAt,
      now: baseNow,
    });
    if (resAllowed.isLeft()) throw resAllowed.value;

    const exactFourHoursBefore = new Date('2026-12-23T10:00:00.000Z');
    const allowedCancel = resAllowed.value.cancel(exactFourHoursBefore);
    expect(allowedCancel.isRight()).toBe(true);
    expect(resAllowed.value.status).toBe('CANCELLED');

    const resExpired = Reservation.create({
      slotId: new UniqueEntityID('slot-1'),
      passengerId: new UniqueEntityID('passenger-1'),
      createdById: new UniqueEntityID('agent-1'),
      scheduledAt,
      now: baseNow,
    });
    if (resExpired.isLeft()) throw resExpired.value;

    const oneSecondTooLate = new Date('2026-12-23T10:00:01.000Z');
    const rejectedCancel = resExpired.value.cancel(oneSecondTooLate);
    expect(rejectedCancel.isLeft()).toBe(true);
    expect(rejectedCancel.value).toBeInstanceOf(CancellationWindowExpiredError);
  });

  it('should enforce strict immutability once reservation reaches COMPLETED or CANCELLED', () => {
    const created = Reservation.create({
      slotId: new UniqueEntityID('slot-1'),
      passengerId: new UniqueEntityID('passenger-1'),
      createdById: new UniqueEntityID('agent-1'),
      scheduledAt: new Date('2026-12-23T16:00:00.000Z'),
      now: baseNow,
    });
    if (created.isLeft()) throw created.value;

    const cancelled = created.value;
    cancelled.cancel(baseNow);

    expect(cancelled.confirm('admin-1', baseNow).value).toBeInstanceOf(
      ImmutableReservationError,
    );
    expect(cancelled.checkIn(baseNow).value).toBeInstanceOf(
      ImmutableReservationError,
    );
    expect(cancelled.complete(baseNow).value).toBeInstanceOf(
      ImmutableReservationError,
    );
    expect(cancelled.cancel(baseNow).value).toBeInstanceOf(
      ImmutableReservationError,
    );
  });
});

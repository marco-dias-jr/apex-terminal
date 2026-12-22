import { makeReservation } from '../../../../../../../test/factories/make-reservation-entities';
import { InMemoryPassengerRepository } from '../../../../../../../test/repositories/in-memory-passenger.repository';
import { InMemoryReservationRepository } from '../../../../../../../test/repositories/in-memory-reservation.repository';
import { InMemorySlotRepository } from '../../../../../../../test/repositories/in-memory-slot.repository';
import { CancellationWindowExpiredError } from '../errors/cancellation-window-expired.error';
import { ImmutableReservationError } from '../errors/immutable-reservation.error';
import { InsufficientPermissionError } from '../errors/insufficient-permission.error';
import { InvalidReservationTransitionError } from '../errors/invalid-reservation-transition.error';
import { CancelReservationUseCase } from './cancel-reservation.use-case';

describe('CancelReservationUseCase', () => {
  let reservationRepository: InMemoryReservationRepository;
  let sut: CancelReservationUseCase;

  beforeEach(() => {
    reservationRepository = new InMemoryReservationRepository(
      new InMemorySlotRepository(),
      new InMemoryPassengerRepository(),
    );
    sut = new CancelReservationUseCase(reservationRepository);
  });

  it('should cancel a PENDING reservation when requested with more than 4 hours advance notice', async () => {
    const reservation = makeReservation({
      scheduledAt: new Date('2026-12-25T18:00:00.000Z'),
      status: 'PENDING',
    });
    reservationRepository.items.push(reservation);

    const result = await sut.execute({
      reservationId: reservation.id.toString(),
      actorId: 'admin-1',
      actorRole: 'ADMIN',
      now: new Date('2026-12-25T12:00:00.000Z'),
    });

    expect(result.isRight()).toBe(true);
    expect(reservation.status).toBe('CANCELLED');
    expect(reservation.cancelledAt).toEqual(
      new Date('2026-12-25T12:00:00.000Z'),
    );
  });

  it('should cancel a CONFIRMED reservation when requested at least 4 hours before scheduled time', async () => {
    const reservation = makeReservation({
      scheduledAt: new Date('2026-12-25T18:00:00.000Z'),
      status: 'CONFIRMED',
    });
    reservationRepository.items.push(reservation);

    const result = await sut.execute({
      reservationId: reservation.id.toString(),
      actorId: 'agent-1',
      actorRole: 'AGENT',
      now: new Date('2026-12-25T14:00:00.000Z'),
    });

    expect(result.isRight()).toBe(true);
    expect(reservation.status).toBe('CANCELLED');
  });

  it('should reject cancellation with CancellationWindowExpiredError when less than 4 hours remain before scheduled time', async () => {
    const reservation = makeReservation({
      scheduledAt: new Date('2026-12-25T18:00:00.000Z'),
      status: 'CONFIRMED',
    });
    reservationRepository.items.push(reservation);

    const result = await sut.execute({
      reservationId: reservation.id.toString(),
      actorId: 'admin-1',
      actorRole: 'ADMIN',
      now: new Date('2026-12-25T14:30:00.000Z'),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(CancellationWindowExpiredError);
    expect(reservation.status).toBe('CONFIRMED');
  });

  it('should reject cancellation when actor has VIEWER role', async () => {
    const reservation = makeReservation({
      scheduledAt: new Date('2026-12-25T18:00:00.000Z'),
      status: 'PENDING',
    });
    reservationRepository.items.push(reservation);

    const result = await sut.execute({
      reservationId: reservation.id.toString(),
      actorId: 'viewer-1',
      actorRole: 'VIEWER',
      now: new Date('2026-12-25T10:00:00.000Z'),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(InsufficientPermissionError);
  });

  it('should reject cancelling a CHECKED_IN reservation or already COMPLETED reservation', async () => {
    const checkedIn = makeReservation({
      scheduledAt: new Date('2026-12-25T18:00:00.000Z'),
      status: 'CHECKED_IN',
    });
    const completed = makeReservation({
      scheduledAt: new Date('2026-12-25T18:00:00.000Z'),
      status: 'COMPLETED',
    });
    reservationRepository.items.push(checkedIn, completed);

    const checkedInResult = await sut.execute({
      reservationId: checkedIn.id.toString(),
      actorId: 'admin-1',
      actorRole: 'ADMIN',
      now: new Date('2026-12-25T10:00:00.000Z'),
    });
    expect(checkedInResult.isLeft()).toBe(true);
    expect(checkedInResult.value).toBeInstanceOf(
      InvalidReservationTransitionError,
    );

    const completedResult = await sut.execute({
      reservationId: completed.id.toString(),
      actorId: 'admin-1',
      actorRole: 'ADMIN',
      now: new Date('2026-12-25T10:00:00.000Z'),
    });
    expect(completedResult.isLeft()).toBe(true);
    expect(completedResult.value).toBeInstanceOf(ImmutableReservationError);
  });
});

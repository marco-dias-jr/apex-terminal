import { makeReservation } from '../../../../../../../test/factories/make-reservation-entities';
import { InMemoryPassengerRepository } from '../../../../../../../test/repositories/in-memory-passenger.repository';
import { InMemoryReservationRepository } from '../../../../../../../test/repositories/in-memory-reservation.repository';
import { InMemorySlotRepository } from '../../../../../../../test/repositories/in-memory-slot.repository';
import { ImmutableReservationError } from '../errors/immutable-reservation.error';
import { InsufficientPermissionError } from '../errors/insufficient-permission.error';
import { InvalidReservationTransitionError } from '../errors/invalid-reservation-transition.error';
import { CheckInReservationUseCase } from './check-in-reservation.use-case';
import { CompleteReservationUseCase } from './complete-reservation.use-case';

describe('CheckInReservationUseCase & CompleteReservationUseCase', () => {
  let reservationRepository: InMemoryReservationRepository;
  let checkInSut: CheckInReservationUseCase;
  let completeSut: CompleteReservationUseCase;

  beforeEach(() => {
    reservationRepository = new InMemoryReservationRepository(
      new InMemorySlotRepository(),
      new InMemoryPassengerRepository(),
    );
    checkInSut = new CheckInReservationUseCase(reservationRepository);
    completeSut = new CompleteReservationUseCase(reservationRepository);
  });

  it('should check in a CONFIRMED reservation and then complete it when executed by AGENT or ADMIN', async () => {
    const reservation = makeReservation({ status: 'CONFIRMED' });
    reservationRepository.items.push(reservation);

    const checkInResult = await checkInSut.execute({
      reservationId: reservation.id.toString(),
      actorId: 'agent-1',
      actorRole: 'AGENT',
    });
    expect(checkInResult.isRight()).toBe(true);
    expect(reservation.status).toBe('CHECKED_IN');

    const completeResult = await completeSut.execute({
      reservationId: reservation.id.toString(),
      actorId: 'admin-1',
      actorRole: 'ADMIN',
    });
    expect(completeResult.isRight()).toBe(true);
    expect(reservation.status).toBe('COMPLETED');
  });

  it('should reject check-in and completion when actor has VIEWER role', async () => {
    const confirmed = makeReservation({ status: 'CONFIRMED' });
    const checkedIn = makeReservation({ status: 'CHECKED_IN' });
    reservationRepository.items.push(confirmed, checkedIn);

    const checkInDenied = await checkInSut.execute({
      reservationId: confirmed.id.toString(),
      actorId: 'viewer-1',
      actorRole: 'VIEWER',
    });
    expect(checkInDenied.isLeft()).toBe(true);
    expect(checkInDenied.value).toBeInstanceOf(InsufficientPermissionError);

    const completeDenied = await completeSut.execute({
      reservationId: checkedIn.id.toString(),
      actorId: 'viewer-1',
      actorRole: 'VIEWER',
    });
    expect(completeDenied.isLeft()).toBe(true);
    expect(completeDenied.value).toBeInstanceOf(InsufficientPermissionError);
  });

  it('should reject check-in on PENDING reservation and reject any mutation on COMPLETED reservation', async () => {
    const pending = makeReservation({ status: 'PENDING' });
    const completed = makeReservation({ status: 'COMPLETED' });
    reservationRepository.items.push(pending, completed);

    const pendingCheckIn = await checkInSut.execute({
      reservationId: pending.id.toString(),
      actorId: 'agent-1',
      actorRole: 'AGENT',
    });
    expect(pendingCheckIn.isLeft()).toBe(true);
    expect(pendingCheckIn.value).toBeInstanceOf(
      InvalidReservationTransitionError,
    );

    const doubleComplete = await completeSut.execute({
      reservationId: completed.id.toString(),
      actorId: 'agent-1',
      actorRole: 'AGENT',
    });
    expect(doubleComplete.isLeft()).toBe(true);
    expect(doubleComplete.value).toBeInstanceOf(ImmutableReservationError);
  });
});

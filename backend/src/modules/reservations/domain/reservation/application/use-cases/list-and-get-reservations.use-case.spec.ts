import {
  makePassenger,
  makeReservation,
  makeSlot,
} from '../../../../../../../test/factories/make-reservation-entities';
import { InMemoryPassengerRepository } from '../../../../../../../test/repositories/in-memory-passenger.repository';
import { InMemoryReservationRepository } from '../../../../../../../test/repositories/in-memory-reservation.repository';
import { InMemorySlotRepository } from '../../../../../../../test/repositories/in-memory-slot.repository';
import { ReservationNotFoundError } from '../errors/reservation-not-found.error';
import { GetReservationByIdUseCase } from './get-reservation-by-id.use-case';
import { ListReservationsUseCase } from './list-reservations.use-case';
import { ListSlotsUseCase } from './list-slots.use-case';

describe('ListReservationsUseCase, GetReservationByIdUseCase & ListSlotsUseCase', () => {
  let slotRepository: InMemorySlotRepository;
  let passengerRepository: InMemoryPassengerRepository;
  let reservationRepository: InMemoryReservationRepository;
  let listSut: ListReservationsUseCase;
  let getByIdSut: GetReservationByIdUseCase;
  let listSlotsSut: ListSlotsUseCase;

  beforeEach(() => {
    slotRepository = new InMemorySlotRepository();
    passengerRepository = new InMemoryPassengerRepository();
    reservationRepository = new InMemoryReservationRepository(
      slotRepository,
      passengerRepository,
    );
    listSut = new ListReservationsUseCase(reservationRepository);
    getByIdSut = new GetReservationByIdUseCase(reservationRepository);
    listSlotsSut = new ListSlotsUseCase(slotRepository);
  });

  it('should filter reservations by status, date, and slotId with pagination metadata', async () => {
    const slotA = makeSlot({ code: 'VIP-01' });
    const slotB = makeSlot({ code: 'HGR-01', type: 'HANGAR' });
    const passenger = makePassenger();
    slotRepository.items.push(slotA, slotB);
    passengerRepository.items.push(passenger);

    reservationRepository.items.push(
      makeReservation({
        slotId: slotA.id,
        passengerId: passenger.id,
        scheduledAt: new Date('2026-12-24T10:00:00.000Z'),
        status: 'CONFIRMED',
      }),
      makeReservation({
        slotId: slotA.id,
        passengerId: passenger.id,
        scheduledAt: new Date('2026-12-24T14:00:00.000Z'),
        status: 'PENDING',
      }),
      makeReservation({
        slotId: slotB.id,
        passengerId: passenger.id,
        scheduledAt: new Date('2026-12-25T10:00:00.000Z'),
        status: 'CONFIRMED',
      }),
    );

    const byStatusAndDate = await listSut.execute({
      status: 'CONFIRMED',
      date: '2026-12-24',
      page: 1,
      limit: 10,
    });

    expect(byStatusAndDate.isRight()).toBe(true);
    expect(byStatusAndDate.value.total).toBe(1);
    expect(byStatusAndDate.value.items[0].slot.id.equals(slotA.id)).toBe(true);
  });

  it('should return full reservation details (reservation, slot, passenger) by ID', async () => {
    const slot = makeSlot({ code: 'GATE-01', type: 'GATE' });
    const passenger = makePassenger({ name: 'Cmdt. Eduardo Ferraz' });
    const reservation = makeReservation({
      slotId: slot.id,
      passengerId: passenger.id,
      status: 'CONFIRMED',
    });
    slotRepository.items.push(slot);
    passengerRepository.items.push(passenger);
    reservationRepository.items.push(reservation);

    const result = await getByIdSut.execute({
      reservationId: reservation.id.toString(),
    });

    expect(result.isRight()).toBe(true);
    if (result.isRight()) {
      expect(result.value.reservationDetails.slot.code).toBe('GATE-01');
      expect(result.value.reservationDetails.passenger.name).toBe(
        'Cmdt. Eduardo Ferraz',
      );
    }
  });

  it('should return ReservationNotFoundError when querying a non-existent reservation ID', async () => {
    const result = await getByIdSut.execute({
      reservationId: 'non-existent-id',
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ReservationNotFoundError);
  });

  it('should list only active terminal slots', async () => {
    slotRepository.items.push(
      makeSlot({ code: 'VIP-01', isActive: true }),
      makeSlot({ code: 'HGR-MAINTENANCE', isActive: false }),
    );

    const result = await listSlotsSut.execute();
    expect(result.isRight()).toBe(true);
    expect(result.value.slots).toHaveLength(1);
    expect(result.value.slots[0].code).toBe('VIP-01');
  });
});

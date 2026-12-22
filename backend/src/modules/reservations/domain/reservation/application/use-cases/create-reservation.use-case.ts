import { Either, left, right } from '../../../../../../core/either';
import { UniqueEntityID } from '../../../../../../core/entities/unique-entity-id';
import {
  Passenger,
  PassengerCategory,
} from '../../enterprise/entities/passenger';
import { Reservation, UserRole } from '../../enterprise/entities/reservation';
import { ReservationDetails } from '../../enterprise/entities/reservation-details';
import { InsufficientPermissionError } from '../errors/insufficient-permission.error';
import { InvalidSlotScheduleError } from '../errors/invalid-slot-schedule.error';
import { SlotNotAvailableError } from '../errors/slot-not-available.error';
import { SlotNotFoundError } from '../errors/slot-not-found.error';
import { PassengerRepository } from '../repositories/passenger.repository';
import { ReservationRepository } from '../repositories/reservation.repository';
import { SlotRepository } from '../repositories/slot.repository';

export interface CreateReservationUseCaseRequest {
  actorId: string;
  actorRole: UserRole;
  slotId: string;
  scheduledAt: Date;
  passenger: {
    name: string;
    email: string;
    document: string;
    category: PassengerCategory;
  };
  notes?: string | null;
  now?: Date;
}

export type CreateReservationUseCaseError =
  | InsufficientPermissionError
  | SlotNotFoundError
  | InvalidSlotScheduleError
  | SlotNotAvailableError;

export type CreateReservationUseCaseResponse = Either<
  CreateReservationUseCaseError,
  { reservationDetails: ReservationDetails }
>;

export class CreateReservationUseCase {
  constructor(
    private readonly reservationRepository: ReservationRepository,
    private readonly slotRepository: SlotRepository,
    private readonly passengerRepository: PassengerRepository,
  ) {}

  async execute(
    request: CreateReservationUseCaseRequest,
  ): Promise<CreateReservationUseCaseResponse> {
    if (request.actorRole !== 'ADMIN' && request.actorRole !== 'AGENT') {
      return left(
        new InsufficientPermissionError(
          request.actorRole,
          'create reservation',
        ),
      );
    }

    const slot = await this.slotRepository.findById(request.slotId);
    if (!slot || !slot.isAvailableForBooking()) {
      return left(new SlotNotFoundError(request.slotId));
    }

    const now = request.now ?? new Date();

    if (!Reservation.isValidSlotGranularity(request.scheduledAt)) {
      return left(
        new InvalidSlotScheduleError(
          'Scheduled time must align to closed 30-minute blocks (:00 or :30) with zero seconds and milliseconds.',
        ),
      );
    }

    if (request.scheduledAt.getTime() <= now.getTime()) {
      return left(
        new InvalidSlotScheduleError('Scheduled time must be in the future.'),
      );
    }

    const hasActiveConflict =
      await this.reservationRepository.existsActiveBySlotAndDate(
        slot.id.toString(),
        request.scheduledAt,
      );

    if (hasActiveConflict) {
      return left(
        new SlotNotAvailableError(slot.id.toString(), request.scheduledAt),
      );
    }

    const candidatePassenger = Passenger.create({
      name: request.passenger.name,
      email: request.passenger.email,
      document: request.passenger.document,
      category: request.passenger.category,
      createdAt: now,
    });

    const passenger =
      await this.passengerRepository.upsertByDocument(candidatePassenger);

    const reservationOrError = Reservation.create({
      slotId: slot.id,
      passengerId: passenger.id,
      createdById: new UniqueEntityID(request.actorId),
      scheduledAt: request.scheduledAt,
      notes: request.notes,
      now,
    });

    if (reservationOrError.isLeft()) {
      return left(reservationOrError.value);
    }

    const reservation = reservationOrError.value;
    await this.reservationRepository.create(reservation);

    return right({
      reservationDetails: {
        reservation,
        slot,
        passenger,
      },
    });
  }
}

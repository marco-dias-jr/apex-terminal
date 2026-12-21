import { Either, left, right } from '../../../../../../core/either';
import { AggregateRoot } from '../../../../../../core/entities/aggregate-root';
import { UniqueEntityID } from '../../../../../../core/entities/unique-entity-id';
import { CancellationWindowExpiredError } from '../../application/errors/cancellation-window-expired.error';
import { ImmutableReservationError } from '../../application/errors/immutable-reservation.error';
import { InvalidReservationTransitionError } from '../../application/errors/invalid-reservation-transition.error';
import { InvalidSlotScheduleError } from '../../application/errors/invalid-slot-schedule.error';
import { ReservationConfirmedEvent } from '../events/reservation-confirmed.event';

export const RESERVATION_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'CHECKED_IN',
  'COMPLETED',
  'CANCELLED',
] as const;

export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const USER_ROLES = ['ADMIN', 'AGENT', 'VIEWER'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const CANCELLATION_MIN_ADVANCE_HOURS = 4;
const HOUR_IN_MS = 60 * 60 * 1000;

export interface ReservationProps {
  slotId: UniqueEntityID;
  passengerId: UniqueEntityID;
  createdById: UniqueEntityID;
  scheduledAt: Date;
  status: ReservationStatus;
  notes: string | null;
  confirmedAt: Date | null;
  checkedInAt: Date | null;
  completedAt: Date | null;
  cancelledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateReservationProps {
  slotId: UniqueEntityID;
  passengerId: UniqueEntityID;
  createdById: UniqueEntityID;
  scheduledAt: Date;
  notes?: string | null;
  now?: Date;
}

export class Reservation extends AggregateRoot<ReservationProps> {
  get slotId(): UniqueEntityID {
    return this.props.slotId;
  }

  get passengerId(): UniqueEntityID {
    return this.props.passengerId;
  }

  get createdById(): UniqueEntityID {
    return this.props.createdById;
  }

  get scheduledAt(): Date {
    return this.props.scheduledAt;
  }

  get status(): ReservationStatus {
    return this.props.status;
  }

  get notes(): string | null {
    return this.props.notes;
  }

  get confirmedAt(): Date | null {
    return this.props.confirmedAt;
  }

  get checkedInAt(): Date | null {
    return this.props.checkedInAt;
  }

  get completedAt(): Date | null {
    return this.props.completedAt;
  }

  get cancelledAt(): Date | null {
    return this.props.cancelledAt;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  static isValidSlotGranularity(date: Date): boolean {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
      return false;
    }

    const minutes = date.getUTCMinutes();
    const seconds = date.getUTCSeconds();
    const milliseconds = date.getUTCMilliseconds();

    return (minutes === 0 || minutes === 30) && seconds === 0 && milliseconds === 0;
  }

  isImmutable(): boolean {
    return this.props.status === 'COMPLETED' || this.props.status === 'CANCELLED';
  }

  occupiesSlot(): boolean {
    return this.props.status === 'CONFIRMED' || this.props.status === 'CHECKED_IN';
  }

  static create(
    input: CreateReservationProps,
    id?: UniqueEntityID,
  ): Either<InvalidSlotScheduleError, Reservation> {
    if (!Reservation.isValidSlotGranularity(input.scheduledAt)) {
      return left(
        new InvalidSlotScheduleError(
          'Scheduled time must align to closed 30-minute blocks (:00 or :30) with zero seconds and milliseconds.',
        ),
      );
    }

    const now = input.now ?? new Date();
    if (input.scheduledAt.getTime() <= now.getTime()) {
      return left(
        new InvalidSlotScheduleError(
          'Scheduled time must be in the future.',
        ),
      );
    }

    const normalizedNotes = input.notes?.trim() ? input.notes.trim() : null;

    return right(
      new Reservation(
        {
          slotId: input.slotId,
          passengerId: input.passengerId,
          createdById: input.createdById,
          scheduledAt: input.scheduledAt,
          status: 'PENDING',
          notes: normalizedNotes,
          confirmedAt: null,
          checkedInAt: null,
          completedAt: null,
          cancelledAt: null,
          createdAt: now,
          updatedAt: now,
        },
        id,
      ),
    );
  }

  static reconstitute(props: ReservationProps, id: UniqueEntityID): Reservation {
    return new Reservation(props, id);
  }

  confirm(
    confirmedByUserId: string,
    now: Date = new Date(),
  ): Either<ImmutableReservationError | InvalidReservationTransitionError, void> {
    if (this.isImmutable()) {
      return left(
        new ImmutableReservationError(this.id.toString(), this.props.status),
      );
    }

    if (this.props.status !== 'PENDING') {
      return left(
        new InvalidReservationTransitionError(this.props.status, 'CONFIRMED'),
      );
    }

    this.props.status = 'CONFIRMED';
    this.props.confirmedAt = now;
    this.props.updatedAt = now;

    this.addDomainEvent(
      new ReservationConfirmedEvent(this, confirmedByUserId, now),
    );

    return right(undefined);
  }

  checkIn(
    now: Date = new Date(),
  ): Either<ImmutableReservationError | InvalidReservationTransitionError, void> {
    if (this.isImmutable()) {
      return left(
        new ImmutableReservationError(this.id.toString(), this.props.status),
      );
    }

    if (this.props.status !== 'CONFIRMED') {
      return left(
        new InvalidReservationTransitionError(this.props.status, 'CHECKED_IN'),
      );
    }

    this.props.status = 'CHECKED_IN';
    this.props.checkedInAt = now;
    this.props.updatedAt = now;

    return right(undefined);
  }

  complete(
    now: Date = new Date(),
  ): Either<ImmutableReservationError | InvalidReservationTransitionError, void> {
    if (this.isImmutable()) {
      return left(
        new ImmutableReservationError(this.id.toString(), this.props.status),
      );
    }

    if (this.props.status !== 'CHECKED_IN') {
      return left(
        new InvalidReservationTransitionError(this.props.status, 'COMPLETED'),
      );
    }

    this.props.status = 'COMPLETED';
    this.props.completedAt = now;
    this.props.updatedAt = now;

    return right(undefined);
  }

  cancel(
    now: Date = new Date(),
  ): Either<
    | ImmutableReservationError
    | InvalidReservationTransitionError
    | CancellationWindowExpiredError,
    void
  > {
    if (this.isImmutable()) {
      return left(
        new ImmutableReservationError(this.id.toString(), this.props.status),
      );
    }

    if (this.props.status !== 'PENDING' && this.props.status !== 'CONFIRMED') {
      return left(
        new InvalidReservationTransitionError(this.props.status, 'CANCELLED'),
      );
    }

    const minAdvanceMs = CANCELLATION_MIN_ADVANCE_HOURS * HOUR_IN_MS;
    const remainingMs = this.props.scheduledAt.getTime() - now.getTime();

    if (remainingMs < minAdvanceMs) {
      return left(
        new CancellationWindowExpiredError(this.props.scheduledAt, now),
      );
    }

    this.props.status = 'CANCELLED';
    this.props.cancelledAt = now;
    this.props.updatedAt = now;

    return right(undefined);
  }
}

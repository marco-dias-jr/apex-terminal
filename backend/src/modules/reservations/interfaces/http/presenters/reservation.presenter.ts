import { Reservation } from '../../../domain/reservation/enterprise/entities/reservation';
import { ReservationDetails } from '../../../domain/reservation/enterprise/entities/reservation-details';
import { SlotHttpResponse, SlotPresenter } from './slot.presenter';

export interface ReservationHttpResponse {
  id: string;
  slotId: string;
  passengerId: string;
  createdById: string;
  scheduledAt: string;
  status: string;
  notes: string | null;
  confirmedAt: string | null;
  checkedInAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReservationDetailsHttpResponse extends ReservationHttpResponse {
  slot: SlotHttpResponse;
  passenger: {
    id: string;
    name: string;
    email: string;
    document: string;
    category: string;
  };
}

export class ReservationPresenter {
  static toHTTP(reservation: Reservation): ReservationHttpResponse {
    return {
      id: reservation.id.toString(),
      slotId: reservation.slotId.toString(),
      passengerId: reservation.passengerId.toString(),
      createdById: reservation.createdById.toString(),
      scheduledAt: reservation.scheduledAt.toISOString(),
      status: reservation.status,
      notes: reservation.notes,
      confirmedAt: reservation.confirmedAt?.toISOString() ?? null,
      checkedInAt: reservation.checkedInAt?.toISOString() ?? null,
      completedAt: reservation.completedAt?.toISOString() ?? null,
      cancelledAt: reservation.cancelledAt?.toISOString() ?? null,
      createdAt: reservation.createdAt.toISOString(),
      updatedAt: reservation.updatedAt.toISOString(),
    };
  }

  static toDetailsHTTP(
    details: ReservationDetails,
  ): ReservationDetailsHttpResponse {
    return {
      ...ReservationPresenter.toHTTP(details.reservation),
      slot: SlotPresenter.toHTTP(details.slot),
      passenger: {
        id: details.passenger.id.toString(),
        name: details.passenger.name,
        email: details.passenger.email,
        document: details.passenger.document,
        category: details.passenger.category,
      },
    };
  }
}

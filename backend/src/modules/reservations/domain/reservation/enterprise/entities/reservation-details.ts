import { Passenger } from './passenger';
import { Reservation } from './reservation';
import { Slot } from './slot';

export interface ReservationDetails {
  reservation: Reservation;
  slot: Slot;
  passenger: Passenger;
}

import { Passenger } from '../../enterprise/entities/passenger';

export abstract class PassengerRepository {
  abstract findById(id: string): Promise<Passenger | null>;
  abstract upsertByDocument(passenger: Passenger): Promise<Passenger>;
}

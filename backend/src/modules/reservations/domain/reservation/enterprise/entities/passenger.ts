import { Entity } from '../../../../../../core/entities/entity';
import { UniqueEntityID } from '../../../../../../core/entities/unique-entity-id';

export const PASSENGER_CATEGORIES = [
  'VIP',
  'CREW',
  'SERVICE_PROVIDER',
] as const;

export type PassengerCategory = (typeof PASSENGER_CATEGORIES)[number];

export interface PassengerProps {
  name: string;
  email: string;
  document: string;
  category: PassengerCategory;
  createdAt: Date;
}

export interface CreatePassengerInput {
  name: string;
  email: string;
  document: string;
  category: PassengerCategory;
  createdAt?: Date;
}

export class Passenger extends Entity<PassengerProps> {
  get name(): string {
    return this.props.name;
  }

  get email(): string {
    return this.props.email;
  }

  get document(): string {
    return this.props.document;
  }

  get category(): PassengerCategory {
    return this.props.category;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  static normalizeDocument(rawDocument: string): string {
    return rawDocument.trim().toUpperCase();
  }

  static create(input: CreatePassengerInput, id?: UniqueEntityID): Passenger {
    return new Passenger(
      {
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        document: Passenger.normalizeDocument(input.document),
        category: input.category,
        createdAt: input.createdAt ?? new Date(),
      },
      id,
    );
  }
}

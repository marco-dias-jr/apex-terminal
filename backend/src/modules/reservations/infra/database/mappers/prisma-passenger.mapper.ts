import { Passenger as PrismaPassenger, Prisma } from '@prisma/client';
import { UniqueEntityID } from '../../../../../core/entities/unique-entity-id';
import {
  Passenger,
  PassengerCategory,
} from '../../../domain/reservation/enterprise/entities/passenger';

export class PrismaPassengerMapper {
  static toDomain(raw: PrismaPassenger): Passenger {
    return Passenger.create(
      {
        name: raw.name,
        email: raw.email,
        document: raw.document,
        category: raw.category as PassengerCategory,
        createdAt: raw.createdAt,
      },
      new UniqueEntityID(raw.id),
    );
  }

  static toPrisma(passenger: Passenger): Prisma.PassengerUncheckedCreateInput {
    return {
      id: passenger.id.toString(),
      name: passenger.name,
      email: passenger.email,
      document: passenger.document,
      category: passenger.category,
      createdAt: passenger.createdAt,
    };
  }
}

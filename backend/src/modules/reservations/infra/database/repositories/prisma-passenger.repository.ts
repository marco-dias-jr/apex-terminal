import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../../../infra/database/prisma/prisma.service';
import { PassengerRepository } from '../../../domain/reservation/application/repositories/passenger.repository';
import { Passenger } from '../../../domain/reservation/enterprise/entities/passenger';
import { PrismaPassengerMapper } from '../mappers/prisma-passenger.mapper';

@Injectable()
export class PrismaPassengerRepository extends PassengerRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findById(id: string): Promise<Passenger | null> {
    const raw = await this.prisma.passenger.findUnique({ where: { id } });
    return raw ? PrismaPassengerMapper.toDomain(raw) : null;
  }

  async upsertByDocument(passenger: Passenger): Promise<Passenger> {
    const data = PrismaPassengerMapper.toPrisma(passenger);

    try {
      const persisted = await this.prisma.passenger.upsert({
        where: { document: data.document },
        update: {
          name: data.name,
          email: data.email,
          category: data.category,
        },
        create: data,
      });

      return PrismaPassengerMapper.toDomain(persisted);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const winner = await this.prisma.passenger.findUnique({
          where: { document: data.document },
        });
        if (winner) {
          return PrismaPassengerMapper.toDomain(winner);
        }
      }
      throw error;
    }
  }
}

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../infra/database/prisma/prisma.service';
import { SlotRepository } from '../../../domain/reservation/application/repositories/slot.repository';
import { Slot } from '../../../domain/reservation/enterprise/entities/slot';
import { PrismaSlotMapper } from '../mappers/prisma-slot.mapper';

@Injectable()
export class PrismaSlotRepository extends SlotRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findById(id: string): Promise<Slot | null> {
    const raw = await this.prisma.slot.findUnique({ where: { id } });
    return raw ? PrismaSlotMapper.toDomain(raw) : null;
  }

  async findAllActive(): Promise<Slot[]> {
    const rows = await this.prisma.slot.findMany({
      where: { isActive: true },
      orderBy: { code: 'asc' },
    });
    return rows.map(PrismaSlotMapper.toDomain);
  }
}

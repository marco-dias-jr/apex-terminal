import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DomainEvents } from '../../../../../core/events/domain-events';
import { PrismaService } from '../../../../../infra/database/prisma/prisma.service';
import { SlotNotAvailableError } from '../../../domain/reservation/application/errors/slot-not-available.error';
import {
  ListReservationsFilter,
  PaginatedReservationsResult,
  ReservationRepository,
} from '../../../domain/reservation/application/repositories/reservation.repository';
import { Reservation } from '../../../domain/reservation/enterprise/entities/reservation';
import { ReservationDetails } from '../../../domain/reservation/enterprise/entities/reservation-details';
import { PrismaReservationMapper } from '../mappers/prisma-reservation.mapper';

@Injectable()
export class PrismaReservationRepository extends ReservationRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findById(id: string): Promise<Reservation | null> {
    const raw = await this.prisma.reservation.findUnique({ where: { id } });
    return raw ? PrismaReservationMapper.toDomain(raw) : null;
  }

  async findDetailsById(id: string): Promise<ReservationDetails | null> {
    const raw = await this.prisma.reservation.findUnique({
      where: { id },
      include: {
        slot: true,
        passenger: true,
      },
    });

    return raw ? PrismaReservationMapper.toDetailsDomain(raw) : null;
  }

  async findManyWithDetails(
    filter: ListReservationsFilter,
  ): Promise<PaginatedReservationsResult> {
    const where: Prisma.ReservationWhereInput = {};

    if (filter.status) {
      where.status = filter.status;
    }

    if (filter.slotId) {
      where.slotId = filter.slotId;
    }

    if (filter.date) {
      const startOfDay = new Date(`${filter.date}T00:00:00.000Z`);
      const nextDay = new Date(startOfDay);
      nextDay.setUTCDate(nextDay.getUTCDate() + 1);
      where.scheduledAt = {
        gte: startOfDay,
        lt: nextDay,
      };
    }

    const skip = (filter.page - 1) * filter.limit;

    const [total, rows] = await Promise.all([
      this.prisma.reservation.count({ where }),
      this.prisma.reservation.findMany({
        where,
        include: {
          slot: true,
          passenger: true,
        },
        orderBy: { scheduledAt: 'asc' },
        skip,
        take: filter.limit,
      }),
    ]);

    return {
      items: rows.map(PrismaReservationMapper.toDetailsDomain),
      total,
      page: filter.page,
      limit: filter.limit,
      totalPages: Math.max(1, Math.ceil(total / filter.limit)),
    };
  }

  async existsActiveBySlotAndDate(
    slotId: string,
    scheduledAt: Date,
    excludeReservationId?: string,
  ): Promise<boolean> {
    const existing = await this.prisma.reservation.findFirst({
      where: {
        slotId,
        scheduledAt,
        status: { in: ['CONFIRMED', 'CHECKED_IN'] },
        ...(excludeReservationId ? { id: { not: excludeReservationId } } : {}),
      },
      select: { id: true },
    });

    return Boolean(existing);
  }

  async create(reservation: Reservation): Promise<void> {
    await this.prisma.reservation.create({
      data: PrismaReservationMapper.toPrisma(reservation),
    });

    DomainEvents.dispatchEventsForAggregate(reservation.id);
  }

  async save(reservation: Reservation): Promise<void> {
    const data = PrismaReservationMapper.toPrisma(reservation);

    try {
      await this.prisma.reservation.update({
        where: { id: reservation.id.toString() },
        data: {
          status: data.status,
          notes: data.notes,
          confirmedAt: data.confirmedAt,
          checkedInAt: data.checkedInAt,
          completedAt: data.completedAt,
          cancelledAt: data.cancelledAt,
          updatedAt: data.updatedAt,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new SlotNotAvailableError(
          reservation.slotId.toString(),
          reservation.scheduledAt,
        );
      }

      throw error;
    }

    // Dispatch domain events only after persistence succeeds to avoid phantom events on rollback.
    DomainEvents.dispatchEventsForAggregate(reservation.id);
  }
}

import { z } from 'zod';
import { RESERVATION_STATUSES } from '../../../domain/reservation/enterprise/entities/reservation';

export const listReservationsQuerySchema = z.object({
  status: z.enum(RESERVATION_STATUSES).optional(),
  date: z.iso
    .date('date must be a valid YYYY-MM-DD calendar date')
    .optional(),
  slotId: z.uuid('slotId must be a valid UUID').optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type ListReservationsQuery = z.infer<typeof listReservationsQuerySchema>;

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';
import { PASSENGER_CATEGORIES } from '../../../domain/reservation/enterprise/entities/passenger';
import { Reservation } from '../../../domain/reservation/enterprise/entities/reservation';

export const createReservationBodySchema = z.object({
  slotId: z.uuid('slotId must be a valid UUID'),
  scheduledAt: z.iso
    .datetime({ message: 'scheduledAt must be a valid ISO-8601 datetime string' })
    .transform((val) => new Date(val))
    .refine((date) => Reservation.isValidSlotGranularity(date), {
      message:
        'scheduledAt must align to closed 30-minute slot blocks (:00 or :30) with zero seconds',
    }),
  passenger: z.object({
    name: z
      .string()
      .trim()
      .min(2, 'Passenger name must have at least 2 characters')
      .max(120, 'Passenger name must have at most 120 characters'),
    email: z.email('Passenger email must be a valid email address'),
    document: z
      .string()
      .trim()
      .min(4, 'Passenger document must have at least 4 characters')
      .max(40, 'Passenger document must have at most 40 characters'),
    category: z.enum(PASSENGER_CATEGORIES),
  }),
  notes: z
    .string()
    .trim()
    .max(500, 'Notes must have at most 500 characters')
    .optional()
    .nullable(),
});

export type CreateReservationBody = z.infer<typeof createReservationBodySchema>;

class PassengerSwaggerDto {
  @ApiProperty({ example: 'Henrique Vasconcelos' })
  name!: string;

  @ApiProperty({ example: 'henrique@vasconcelos.capital' })
  email!: string;

  @ApiProperty({ example: 'PASS-BR-904122' })
  document!: string;

  @ApiProperty({ enum: PASSENGER_CATEGORIES, example: 'VIP' })
  category!: string;
}

export class CreateReservationSwaggerDto {
  @ApiProperty({ example: 'aaaa1111-1111-4111-8111-111111111111' })
  slotId!: string;

  @ApiProperty({
    example: '2026-12-25T14:30:00.000Z',
    description: 'ISO-8601 UTC timestamp aligned to :00 or :30 blocks',
  })
  scheduledAt!: string;

  @ApiProperty({ type: PassengerSwaggerDto })
  passenger!: PassengerSwaggerDto;

  @ApiPropertyOptional({ example: 'Gulfstream G650ER — Transfer blindado' })
  notes?: string;
}

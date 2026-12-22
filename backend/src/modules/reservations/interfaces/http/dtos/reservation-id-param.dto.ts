import { z } from 'zod';

export const reservationIdParamSchema = z.uuid(
  'Reservation id must be a valid UUID',
);

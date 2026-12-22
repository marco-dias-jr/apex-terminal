import { z } from 'zod';

export function extractZodFieldErrors(
  error: z.ZodError,
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export const loginFormSchema = z.object({
  email: z.email('Informe um e-mail válido.'),
  password: z.string().min(6, 'A senha deve ter ao menos 6 caracteres.'),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;

const optionalQueryParam = <T extends z.ZodType>(schema: T) =>
  z.preprocess((val) => (val === '' ? undefined : val), schema.optional());

export const reservationsQuerySchema = z.object({
  status: optionalQueryParam(
    z.enum(['PENDING', 'CONFIRMED', 'CHECKED_IN', 'COMPLETED', 'CANCELLED']),
  ),
  date: optionalQueryParam(z.iso.date()),
  slotId: optionalQueryParam(z.uuid()),
  page: optionalQueryParam(z.coerce.number().int().min(1)),
});

export type ReservationsQueryValues = z.infer<typeof reservationsQuerySchema>;

export const CLOSED_TIME_SLOTS: string[] = Array.from(
  { length: 34 },
  (_, idx) => {
    const totalMinutes = 6 * 60 + idx * 30; // 06:00 to 22:30 UTC
    const hours = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
    const minutes = String(totalMinutes % 60).padStart(2, '0');
    return `${hours}:${minutes}`;
  },
);

export const createReservationFormSchema = z
  .object({
    slotId: z.uuid('Selecione um recurso/slot válido.'),
    date: z.iso.date('Selecione uma data válida (YYYY-MM-DD).'),
    timeSlot: z
      .string()
      .regex(
        /^\d{2}:(00|30)$/,
        'Selecione um bloco de horário válido (:00 ou :30).',
      ),
    passengerName: z
      .string()
      .trim()
      .min(2, 'Informe o nome completo do passageiro/responsável.')
      .max(120, 'Máximo de 120 caracteres.'),
    passengerEmail: z.email('Informe um e-mail válido para o passageiro.'),
    passengerDocument: z
      .string()
      .trim()
      .min(4, 'Informe passaporte, ANAC ou documento (mín. 4 caracteres).')
      .max(40, 'Máximo de 40 caracteres.'),
    passengerCategory: z.enum(['VIP', 'CREW', 'SERVICE_PROVIDER'], {
      message: 'Selecione a categoria do passageiro.',
    }),
    notes: z
      .string()
      .trim()
      .max(500, 'Observações devem ter no máximo 500 caracteres.')
      .optional(),
  })
  .refine(
    (data) => {
      const scheduled = new Date(`${data.date}T${data.timeSlot}:00.000Z`);
      return (
        !Number.isNaN(scheduled.getTime()) && scheduled.getTime() > Date.now()
      );
    },
    {
      path: ['timeSlot'],
      message: 'O horário selecionado deve estar no futuro (UTC).',
    },
  );

export type CreateReservationFormValues = z.infer<
  typeof createReservationFormSchema
>;

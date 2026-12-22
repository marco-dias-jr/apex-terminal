import {
  createReservationFormSchema,
  loginFormSchema,
  reservationsQuerySchema,
} from './schemas';

describe('Frontend Zod 4 Schemas', () => {
  it('should validate loginFormSchema email format and minimum password length', () => {
    expect(
      loginFormSchema.safeParse({ email: 'bad-email', password: '123' }).success,
    ).toBe(false);

    expect(
      loginFormSchema.safeParse({
        email: 'agent@apexterminal.com',
        password: 'Apex@Agent2026',
      }).success,
    ).toBe(true);
  });

  it('should validate reservationsQuerySchema, normalize empty strings, and reject invalid dates or statuses', () => {
    const valid = reservationsQuerySchema.safeParse({
      status: 'CONFIRMED',
      date: '2026-12-25',
      slotId: '',
      page: '2',
    });

    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data).toEqual({
        status: 'CONFIRMED',
        date: '2026-12-25',
        slotId: undefined,
        page: 2,
      });
    }

    expect(
      reservationsQuerySchema.safeParse({ status: 'INVALID_STATUS' }).success,
    ).toBe(false);
    expect(
      reservationsQuerySchema.safeParse({ date: '2026-02-30' }).success,
    ).toBe(false);
    expect(reservationsQuerySchema.safeParse({ page: '0' }).success).toBe(
      false,
    );
  });

  it('should enforce 30-minute closed time blocks and future UTC dates in createReservationFormSchema', () => {
    const tomorrow = new Date();
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    const tomorrowIsoDate = tomorrow.toISOString().slice(0, 10);

    const validPayload = {
      slotId: 'aaaa1111-1111-4111-8111-111111111111',
      date: tomorrowIsoDate,
      timeSlot: '14:30',
      passengerName: 'Henrique Vasconcelos',
      passengerEmail: 'henrique@vasconcelos.capital',
      passengerDocument: 'PASS-BR-904122',
      passengerCategory: 'VIP' as const,
      notes: 'Gulfstream G650ER',
    };

    expect(createReservationFormSchema.safeParse(validPayload).success).toBe(
      true,
    );

    expect(
      createReservationFormSchema.safeParse({
        ...validPayload,
        timeSlot: '14:15',
      }).success,
    ).toBe(false);

    expect(
      createReservationFormSchema.safeParse({
        ...validPayload,
        date: '2020-01-01',
      }).success,
    ).toBe(false);
  });
});

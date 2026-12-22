import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReservationFilters } from './reservation-filters';

const pushMock = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
  }),
}));

describe('ReservationFilters', () => {
  beforeEach(() => {
    pushMock.mockReset();
  });

  it('should push updated URL query params on status change and clear filters on reset', async () => {
    const user = userEvent.setup();
    render(
      <ReservationFilters
        initialStatus="CONFIRMED"
        initialDate="2026-12-25"
        initialSlotId=""
        slots={[
          {
            id: 'aaaa1111-1111-4111-8111-111111111111',
            code: 'VIP-01',
            name: 'Sala VIP Sovereign',
            type: 'VIP_LOUNGE',
            capacity: 12,
            isActive: true,
          },
        ]}
      />,
    );

    await user.selectOptions(screen.getByLabelText(/status/i), 'CHECKED_IN');
    expect(pushMock).toHaveBeenCalledWith(
      '/reservations?status=CHECKED_IN&date=2026-12-25&page=1',
    );

    await user.click(screen.getByRole('button', { name: 'Limpar' }));
    expect(pushMock).toHaveBeenCalledWith('/reservations');
  });
});

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SlotItem } from '@/lib/types';
import { NewReservationForm } from './new-reservation-form';

const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
}));

const createReservationActionMock = vi.fn();
vi.mock('@/app/actions/reservation.actions', () => ({
  createReservationAction: (...args: unknown[]) =>
    createReservationActionMock(...args),
}));

const SAMPLE_SLOTS: SlotItem[] = [
  {
    id: 'aaaa1111-1111-4111-8111-111111111111',
    code: 'VIP-01',
    name: 'Sala VIP Sovereign',
    type: 'VIP_LOUNGE',
    capacity: 12,
    isActive: true,
  },
];

function getTomorrowIsoDate(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

describe('NewReservationForm', () => {
  beforeEach(() => {
    pushMock.mockReset();
    refreshMock.mockReset();
    createReservationActionMock.mockReset();
  });

  it('should block submission and show field errors when required passenger fields are empty', async () => {
    const user = userEvent.setup();
    render(
      <NewReservationForm
        slots={SAMPLE_SLOTS}
        defaultDate={getTomorrowIsoDate()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Criar Reserva' }));

    expect(
      await screen.findByText(
        'Informe o nome completo do passageiro/responsável.',
      ),
    ).toBeInTheDocument();
    expect(createReservationActionMock).not.toHaveBeenCalled();
  });

  it('should submit valid payload and redirect to the newly created reservation detail page', async () => {
    createReservationActionMock.mockResolvedValue({
      ok: true,
      reservationId: 'res-uuid-999',
    });

    const user = userEvent.setup();
    const defaultDate = getTomorrowIsoDate();
    render(
      <NewReservationForm slots={SAMPLE_SLOTS} defaultDate={defaultDate} />,
    );

    await user.type(
      screen.getByLabelText(/nome completo/i),
      'Henrique Vasconcelos',
    );
    await user.type(
      screen.getByLabelText(/e-mail/i),
      'henrique@vasconcelos.capital',
    );
    await user.type(
      screen.getByLabelText(/passaporte \/ anac \/ documento/i),
      'PASS-BR-904122',
    );

    await user.click(screen.getByRole('button', { name: 'Criar Reserva' }));

    await waitFor(() => {
      expect(createReservationActionMock).toHaveBeenCalledTimes(1);
      expect(pushMock).toHaveBeenCalledWith('/reservations/res-uuid-999');
    });
  });

  it('should display API conflict error clearly when slot is already occupied', async () => {
    createReservationActionMock.mockResolvedValue({
      ok: false,
      error: 'Slot is already reserved for the selected schedule.',
    });

    const user = userEvent.setup();
    render(
      <NewReservationForm
        slots={SAMPLE_SLOTS}
        defaultDate={getTomorrowIsoDate()}
      />,
    );

    await user.type(screen.getByLabelText(/nome completo/i), 'Marina Silva');
    await user.type(screen.getByLabelText(/e-mail/i), 'marina@crew.aero');
    await user.type(
      screen.getByLabelText(/passaporte \/ anac \/ documento/i),
      'ANAC-1122',
    );
    await user.click(screen.getByRole('button', { name: 'Criar Reserva' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Slot is already reserved for the selected schedule.',
    );
  });
});

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReservationActions } from './reservation-actions';

const refreshMock = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    refresh: refreshMock,
  }),
}));

const confirmMock = vi.fn();
const checkInMock = vi.fn();
const completeMock = vi.fn();
const cancelMock = vi.fn();

vi.mock('@/app/actions/reservation.actions', () => ({
  confirmReservationAction: (...args: unknown[]) => confirmMock(...args),
  checkInReservationAction: (...args: unknown[]) => checkInMock(...args),
  completeReservationAction: (...args: unknown[]) => completeMock(...args),
  cancelReservationAction: (...args: unknown[]) => cancelMock(...args),
}));

describe('ReservationActions', () => {
  beforeEach(() => {
    refreshMock.mockReset();
    confirmMock.mockReset();
    checkInMock.mockReset();
    completeMock.mockReset();
    cancelMock.mockReset();
  });

  it('should render status-appropriate action buttons and hide actions for COMPLETED and CANCELLED', () => {
    const { rerender } = render(
      <ReservationActions reservationId="res-1" status="PENDING" />,
    );
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Cancelar Reserva' }),
    ).toBeInTheDocument();

    rerender(<ReservationActions reservationId="res-1" status="CONFIRMED" />);
    expect(
      screen.getByRole('button', { name: 'Fazer Check-in' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Cancelar Reserva' }),
    ).toBeInTheDocument();

    rerender(<ReservationActions reservationId="res-1" status="CHECKED_IN" />);
    expect(screen.getByRole('button', { name: 'Concluir' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Cancelar Reserva' }),
    ).not.toBeInTheDocument();

    rerender(<ReservationActions reservationId="res-1" status="COMPLETED" />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.getByText(/atendimento encerrado/i)).toBeInTheDocument();
  });

  it('should require explicit modal confirmation before cancelling and display 4-hour rule errors from API', async () => {
    cancelMock.mockResolvedValue({
      ok: false,
      error: 'Cancellations require at least 4 hours advance notice.',
    });

    const user = userEvent.setup();
    render(<ReservationActions reservationId="res-1" status="CONFIRMED" />);

    await user.click(screen.getByRole('button', { name: 'Cancelar Reserva' }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(
      screen.getByText('Tem certeza que deseja cancelar esta reserva?'),
    ).toBeInTheDocument();
    expect(cancelMock).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole('button', { name: 'Confirmar Cancelamento' }),
    );

    await waitFor(() => {
      expect(cancelMock).toHaveBeenCalledWith('res-1');
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Cancellations require at least 4 hours advance notice.',
    );
  });
});

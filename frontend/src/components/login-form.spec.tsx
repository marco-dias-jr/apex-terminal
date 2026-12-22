import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginForm } from './login-form';

const pushMock = vi.fn();
const refreshMock = vi.fn();
let redirectParam: string | null = null;

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
  useSearchParams: () => ({
    get: (key: string) => (key === 'redirect' ? redirectParam : null),
  }),
}));

const loginActionMock = vi.fn();
vi.mock('@/app/actions/auth.actions', () => ({
  loginAction: (...args: unknown[]) => loginActionMock(...args),
}));

describe('LoginForm', () => {
  beforeEach(() => {
    pushMock.mockReset();
    refreshMock.mockReset();
    loginActionMock.mockReset();
    redirectParam = null;
  });

  it('should display client-side Zod 4 validation errors without calling loginAction', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(
      await screen.findByText('Informe um e-mail válido.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('A senha deve ter ao menos 6 caracteres.'),
    ).toBeInTheDocument();
    expect(loginActionMock).not.toHaveBeenCalled();
  });

  it('should authenticate, prevent protocol-relative open redirects, and navigate to /reservations', async () => {
    redirectParam = '//malicious.example.com';
    loginActionMock.mockResolvedValue({ ok: true });

    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(
      screen.getByLabelText(/e-mail corporativo/i),
      'agent@apexterminal.com',
    );
    await user.type(screen.getByLabelText(/senha/i), 'Apex@Agent2026');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => {
      expect(loginActionMock).toHaveBeenCalledWith({
        email: 'agent@apexterminal.com',
        password: 'Apex@Agent2026',
      });
      expect(pushMock).toHaveBeenCalledWith('/reservations');
    });
  });

  it('should display server authentication error alert when credentials are rejected', async () => {
    loginActionMock.mockResolvedValue({
      ok: false,
      error: 'Invalid email or password.',
    });

    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(
      screen.getByLabelText(/e-mail corporativo/i),
      'agent@apexterminal.com',
    );
    await user.type(screen.getByLabelText(/senha/i), 'WrongPass123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid email or password.',
    );
  });
});

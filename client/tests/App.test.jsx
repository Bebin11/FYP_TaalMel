import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../src/App';

describe('TaalMel client auth flows', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Home page at /', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes initialUser={null} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: /find your band/i })).toBeInTheDocument();
  });

  it('redirects /dashboard to /login when unauthenticated', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppRoutes initialUser={null} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: /log in/i })).toBeInTheDocument();
  });

  it('submits Register form and navigates to Check Email page', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Verification link sent' }),
    });

    render(
      <MemoryRouter initialEntries={['/register']}>
        <AppRoutes initialUser={null} />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: 'Bebin' },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'bebin@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'Password123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /check your email/i })).toBeInTheDocument();
    });
  });

  it('verifies email token on /verify-email', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Email verified successfully' }),
    });

    render(
      <MemoryRouter initialEntries={['/verify-email?token=abc123']}>
        <AppRoutes initialUser={null} />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/email verified successfully/i)).toBeInTheDocument();
    });
  });

  it('logs in and displays roles with statuses on Dashboard, then logs out', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          csrfToken: 'csrf-123',
          user: {
            id: 'u-1',
            displayName: 'Bebin',
            email: 'bebin@example.com',
            roles: [
              { role: 'musician', status: 'active' },
              { role: 'venue_owner', status: 'pending' },
            ],
          },
        }),
      })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ application: null }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ message: 'Logged out' }),
      });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes initialUser={null} />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'bebin@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'Password123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /dashboard/i })).toBeInTheDocument();
    });

    expect(screen.getByText('active')).toBeInTheDocument();
    expect(screen.getByText('pending')).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /log out/i })[0]);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /log in/i })).toBeInTheDocument();
    });
  });
});

it('checks password confirmation and clears the fields after saving', async () => {
  const save = vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce({ ok: true, json: async () => ({ ok: true }) });
  try {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppRoutes initialUser={{ displayName: 'Member', roles: [] }} />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText('Profile settings'));
    fireEvent.click(screen.getByText('Change password'));
    const current = screen.getByLabelText('Current password');
    const next = screen.getByLabelText('New password');
    const confirm = screen.getByLabelText('Confirm new password');
    fireEvent.change(current, { target: { value: 'FirstPass12' } });
    fireEvent.change(next, { target: { value: 'NextPass34' } });
    fireEvent.change(confirm, { target: { value: 'TypoPass34' } });
    fireEvent.click(screen.getByText('Update password'));
    expect(screen.getByRole('alert')).toHaveTextContent('do not match');
    expect(save).not.toHaveBeenCalled();
    fireEvent.change(confirm, { target: { value: 'NextPass34' } });
    fireEvent.click(screen.getByText('Update password'));
    expect(await screen.findByRole('status')).toHaveTextContent('Password changed');
    expect(save).toHaveBeenCalledWith(
      '/api/auth/password',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ currentPassword: 'FirstPass12', newPassword: 'NextPass34' }),
      }),
    );
    for (const input of [current, next, confirm]) expect(input).toHaveValue('');
  } finally {
    save.mockRestore();
  }
});

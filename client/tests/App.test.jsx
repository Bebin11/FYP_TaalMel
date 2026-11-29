import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../src/App';

describe('App routing', () => {
  it('renders Home page at /', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: /welcome to taalmel/i })).toBeInTheDocument();
  });

  it('renders Register page at /register', () => {
    render(
      <MemoryRouter initialEntries={['/register']}>
        <AppRoutes />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: /create an account/i })).toBeInTheDocument();
  });

  it('renders Login page at /login', () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: /log in/i })).toBeInTheDocument();
  });

  it('redirects /dashboard to /login when unauthenticated', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppRoutes isAuthenticated={false} />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: /log in/i })).toBeInTheDocument();
  });

  it('renders Dashboard when authenticated', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppRoutes isAuthenticated={true} />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: /dashboard/i })).toBeInTheDocument();
  });
});

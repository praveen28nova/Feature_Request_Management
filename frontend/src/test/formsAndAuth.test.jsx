import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../components/Toast.jsx';
import { AuthProvider } from '../auth/AuthContext.jsx';
import RequireAuth from '../auth/RequireAuth.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import RegisterPage from '../pages/RegisterPage.jsx';
import RequestFormPage from '../pages/RequestFormPage.jsx';
import { ApiError } from '../api/client.js';
import { authApi, featureRequestsApi } from '../api/endpoints.js';

vi.mock('../api/endpoints.js', () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
    me: vi.fn(),
  },
  featureRequestsApi: {
    create: vi.fn(),
    update: vi.fn(),
    get: vi.fn(),
    list: vi.fn(),
    listPublic: vi.fn(),
  },
  usersApi: {
    list: vi.fn(),
    get: vi.fn(),
    setActive: vi.fn(),
  },
}));

function renderWithProviders(ui, initialEntries = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ToastProvider>
        <AuthProvider>{ui}</AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('Auth and Form workflows', () => {
  it('validates login fields client-side and preserves input on backend error', async () => {
    authApi.login.mockRejectedValueOnce(new ApiError('Invalid email or password', 401));

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
      </Routes>,
      ['/login'],
    );

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();

    const emailInput = screen.getByLabelText('Email');
    const passwordInput = screen.getByLabelText('Password');
    fireEvent.change(emailInput, { target: { value: 'user@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'wrongpass' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
    expect(emailInput).toHaveValue('user@example.com');
    expect(passwordInput).toHaveValue('wrongpass');
  });

  it('shows inline email error on 409 duplicate email during registration', async () => {
    authApi.register.mockRejectedValueOnce(new ApiError('An account with this email already exists', 409));

    renderWithProviders(
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
      </Routes>,
      ['/register'],
    );

    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Jane Doe' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'jane@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => {
      expect(screen.getAllByText('An account with this email already exists').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('blocks non-admin user from admin route via RequireAuth', async () => {
    localStorage.setItem('fr_auth_token', 'fake-token');
    authApi.me.mockResolvedValueOnce({
      success: true,
      data: { id: 'u1', name: 'Regular User', email: 'u@example.com', role: 'USER', active: true },
    });

    renderWithProviders(
      <Routes>
        <Route
          path="/admin/users"
          element={
            <RequireAuth roles={['ADMIN']}>
              <div>Admin Secret</div>
            </RequireAuth>
          }
        />
      </Routes>,
      ['/admin/users'],
    );

    expect(await screen.findByText('Access Restricted')).toBeInTheDocument();
    expect(screen.queryByText('Admin Secret')).not.toBeInTheDocument();
  });

  it('validates RequestFormPage and maps 409 duplicate title onto title field', async () => {
    localStorage.setItem('fr_auth_token', 'fake-token');
    authApi.me.mockResolvedValueOnce({
      success: true,
      data: { id: 'u1', name: 'Regular User', email: 'u@example.com', role: 'USER', active: true },
    });
    featureRequestsApi.create.mockRejectedValueOnce(
      new ApiError('A feature request with this title already exists', 409),
    );

    renderWithProviders(
      <Routes>
        <Route
          path="/requests/new"
          element={
            <RequireAuth>
              <RequestFormPage />
            </RequireAuth>
          }
        />
      </Routes>,
      ['/requests/new'],
    );

    const submitBtn = await screen.findByRole('button', { name: 'Submit Request' });
    fireEvent.click(submitBtn);
    expect(await screen.findByText('Title is required')).toBeInTheDocument();
    expect(screen.getByText('Description is required')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Dark mode support' } });
    fireEvent.change(screen.getByLabelText('Description'), {
      target: { value: 'Add dark theme across all pages.' },
    });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(
        screen.getAllByText('A feature request with this title already exists').length,
      ).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getByLabelText('Title')).toHaveValue('Dark mode support');
  });
});

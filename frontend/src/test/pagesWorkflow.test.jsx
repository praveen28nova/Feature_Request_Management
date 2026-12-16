import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../components/Toast.jsx';
import { AuthProvider } from '../auth/AuthContext.jsx';
import RequireAuth from '../auth/RequireAuth.jsx';
import RequestDetailPage from '../pages/RequestDetailPage.jsx';
import PublicBoardPage from '../pages/PublicBoardPage.jsx';
import UsersPage from '../pages/admin/UsersPage.jsx';
import { authApi, featureRequestsApi, usersApi } from '../api/endpoints.js';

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
    updateStatus: vi.fn(),
    updateVisibility: vi.fn(),
    manage: vi.fn(),
    remove: vi.fn(),
  },
  usersApi: {
    list: vi.fn(),
    get: vi.fn(),
    setActive: vi.fn(),
  },
}));

function renderAuthenticated(ui, user, initialEntries) {
  localStorage.setItem('fr_auth_token', 'jwt-test-token');
  authApi.me.mockResolvedValueOnce({ success: true, data: user });
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ToastProvider>
        <AuthProvider>{ui}</AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('RequestDetail, PublicBoard, and Admin Users workflows', () => {
  it('allows ADMIN to update status and manage remarks on RequestDetailPage', async () => {
    const admin = { id: 'a1', name: 'Admin', email: 'admin@example.com', role: 'ADMIN', active: true };
    const sampleRequest = {
      id: 'req-1',
      requestNo: 'FR-2026-ABC123',
      title: 'Dark Mode',
      description: 'Add a toggleable dark theme.',
      status: 'PENDING',
      visibility: 'PUBLIC',
      adminRemarks: null,
      createdBy: { userId: 'u1', name: 'Jane', email: 'jane@example.com' },
      updatedBy: { userId: 'u1', name: 'Jane', email: 'jane@example.com' },
      createdAt: '2026-12-16T05:00:00Z',
      updatedAt: '2026-12-16T05:00:00Z',
      version: 0,
    };

    featureRequestsApi.get.mockResolvedValueOnce({ success: true, data: sampleRequest });
    featureRequestsApi.updateStatus.mockResolvedValueOnce({
      success: true,
      data: { ...sampleRequest, status: 'PLANNED', version: 1 },
    });

    renderAuthenticated(
      <Routes>
        <Route
          path="/requests/:id"
          element={
            <RequireAuth>
              <RequestDetailPage />
            </RequireAuth>
          }
        />
      </Routes>,
      admin,
      ['/requests/req-1'],
    );

    expect(await screen.findByText('Dark Mode')).toBeInTheDocument();
    const statusSelect = screen.getByLabelText('Quick Status Update');
    fireEvent.change(statusSelect, { target: { value: 'PLANNED' } });
    const applyButtons = screen.getAllByRole('button', { name: 'Apply' });
    fireEvent.click(applyButtons[0]);

    await waitFor(() => {
      expect(featureRequestsApi.updateStatus).toHaveBeenCalledWith('req-1', { status: 'PLANNED' });
    });
  });

  it('opens read-only modal on PublicBoardPage for requests not owned by USER', async () => {
    const user = { id: 'u1', name: 'Jane', email: 'jane@example.com', role: 'USER', active: true };
    featureRequestsApi.listPublic.mockResolvedValueOnce({
      success: true,
      data: {
        content: [
          {
            id: 'req-2',
            requestNo: 'FR-2026-XYZ999',
            title: 'CSV Export',
            description: 'Export all records as CSV.',
            status: 'PLANNED',
            visibility: 'PUBLIC',
            adminRemarks: 'Scheduled for Q1.',
            createdBy: { userId: 'u2', name: 'Other User', email: 'other@example.com' },
            createdAt: '2026-12-16T05:00:00Z',
            updatedAt: '2026-12-16T05:00:00Z',
          },
        ],
        number: 0,
        totalPages: 1,
        totalElements: 1,
        first: true,
        last: true,
        size: 12,
      },
    });

    renderAuthenticated(
      <Routes>
        <Route
          path="/public-board"
          element={
            <RequireAuth>
              <PublicBoardPage />
            </RequireAuth>
          }
        />
      </Routes>,
      user,
      ['/public-board'],
    );

    expect(await screen.findByText('CSV Export')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Admin Remarks')).toBeInTheDocument();
  });

  it('allows ADMIN to inspect and toggle user active state on UsersPage', async () => {
    const admin = { id: 'a1', name: 'Admin', email: 'admin@example.com', role: 'ADMIN', active: true };
    const targetUser = {
      id: 'u1',
      name: 'Jane Doe',
      email: 'jane@example.com',
      role: 'USER',
      active: true,
      lastLoginAt: '2026-12-16T05:00:00Z',
      createdAt: '2026-12-15T05:00:00Z',
    };

    usersApi.list.mockResolvedValueOnce({ success: true, data: [targetUser] });
    usersApi.setActive.mockResolvedValueOnce({
      success: true,
      data: { ...targetUser, active: false },
    });

    renderAuthenticated(
      <Routes>
        <Route
          path="/admin/users"
          element={
            <RequireAuth roles={['ADMIN']}>
              <UsersPage />
            </RequireAuth>
          }
        />
      </Routes>,
      admin,
      ['/admin/users'],
    );

    expect(await screen.findAllByText('Jane Doe')).not.toHaveLength(0);
    const deactivateButtons = screen.getAllByRole('button', { name: 'Deactivate' });
    fireEvent.click(deactivateButtons[0]);

    expect(await screen.findByText('Deactivate User')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Deactivate' }));

    await waitFor(() => {
      expect(usersApi.setActive).toHaveBeenCalledWith('u1', false);
    });
  });
});

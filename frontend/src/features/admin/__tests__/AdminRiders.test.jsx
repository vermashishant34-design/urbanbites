// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ORDER_STATUS, ROLES, ROUTES } from '../../../constants/index.js';
import { RequireAdmin } from '../../auth/components/RequireAdmin.jsx';
import { AuthProvider } from '../../auth/context/AuthContext.jsx';
import * as adminApi from '../api/adminApi.js';
import { AdminLayout } from '../../../routes/admin/AdminLayout.jsx';
import { AdminOrderDetailsPage } from '../../../routes/admin/AdminOrderDetailsPage.jsx';
import { AdminRidersPage } from '../../../routes/admin/AdminRidersPage.jsx';

vi.mock('../../../lib/socket.js', () => ({
  createSocket: vi.fn(() => ({
    on: vi.fn(),
    off: vi.fn(),
    connect: vi.fn(),
    disconnect: vi.fn(),
  })),
}));

vi.mock('../api/adminApi.js', () => ({
  fetchAdminRidersRequest: vi.fn(),
  createAdminRiderRequest: vi.fn(),
  fetchAdminOrderByIdRequest: vi.fn(),
  assignOrderToRiderRequest: vi.fn(),
  updateAdminOrderStatusRequest: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const adminUser = {
  _id: 'admin-1',
  fullName: 'Chef Admin',
  email: 'admin@urbanbites.test',
  role: ROLES.ADMIN,
};

const sampleRiders = [
  {
    _id: 'r-1',
    fullName: 'Vikram Singh',
    email: 'vikram@urbanbites.test',
    phone: '9876543210',
    isAvailable: true,
    activeOrder: null,
  },
  {
    _id: 'r-2',
    fullName: 'Arjun Patel',
    email: 'arjun@urbanbites.test',
    phone: '9876543211',
    isAvailable: false,
    activeOrder: { orderNumber: 'UB-1020', deliveryStatus: 'out_for_delivery' },
  },
];

function renderAdminRoute(user, initialRoute) {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthProvider initialUser={user} skipInitialFetch>
        <Routes>
          <Route
            path={ROUTES.ADMIN}
            element={
              <RequireAdmin>
                <AdminLayout />
              </RequireAdmin>
            }
          >
            <Route path="riders" element={<AdminRidersPage />} />
            <Route path="orders/:id" element={<AdminOrderDetailsPage />} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Admin Rider Management & Available Rider Assignment UI', () => {
  it('blocks Customer and Rider from accessing /admin/riders', () => {
    renderAdminRoute({ ...adminUser, role: ROLES.CUSTOMER }, `${ROUTES.ADMIN}/riders`);
    expect(screen.getByText(/Admin Access Required/i)).toBeTruthy();

    cleanup();
    renderAdminRoute({ ...adminUser, role: ROLES.RIDER }, `${ROUTES.ADMIN}/riders`);
    expect(screen.getByText(/Admin Access Required/i)).toBeTruthy();
  });

  it('displays riders with availability status and allows Admin to create a new rider account', async () => {
    adminApi.fetchAdminRidersRequest.mockResolvedValue({ riders: sampleRiders });
    adminApi.createAdminRiderRequest.mockResolvedValue({
      rider: {
        _id: 'r-3',
        fullName: 'Rohan Das',
        email: 'rohan@urbanbites.test',
        phone: '9876543212',
      },
    });

    renderAdminRoute(adminUser, `${ROUTES.ADMIN}/riders`);

    await waitFor(() => {
      expect(screen.getByText('Vikram Singh')).toBeTruthy();
      expect(screen.getByText('Arjun Patel')).toBeTruthy();
    });

    expect(screen.getByText('Available')).toBeTruthy();
    expect(screen.getByText(/Busy \(UB-1020\)/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Create Rider Account/i }));

    fireEvent.change(screen.getByLabelText(/Full Name/i), {
      target: { value: 'Rohan Das' },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'rohan@urbanbites.test' },
    });
    fireEvent.change(screen.getByLabelText(/Phone Number/i), {
      target: { value: '9876543212' },
    });
    fireEvent.change(screen.getByLabelText(/^Password \*/i), {
      target: { value: 'RiderPass123' },
    });
    fireEvent.change(screen.getByLabelText(/Confirm Password/i), {
      target: { value: 'RiderPass123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /^Create Rider$/i }));

    await waitFor(() => {
      expect(adminApi.createAdminRiderRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: 'Rohan Das',
          email: 'rohan@urbanbites.test',
          phone: '9876543212',
        })
      );
    });
    expect(screen.getByText(/Rider account created for Rohan Das/i)).toBeTruthy();
  });

  it('shows only available riders in AdminOrderDetailsPage and displays message when none are available', async () => {
    adminApi.fetchAdminOrderByIdRequest.mockResolvedValue({
      order: {
        _id: 'ord-1',
        orderNumber: 'UB-5001',
        createdAt: '2026-12-04T01:00:00.000Z',
        status: ORDER_STATUS.READY_FOR_PICKUP,
        deliveryStatus: 'unassigned',
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        shippingAddress: {
          fullName: 'Aarav',
          mobile: '9876543210',
          houseNo: 'B-402',
          street: 'MG Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          pinCode: '560001',
        },
        items: [],
        pricing: { total: 200 },
      },
      allowedNextStatuses: [ORDER_STATUS.OUT_FOR_DELIVERY],
    });
    adminApi.fetchAdminRidersRequest.mockResolvedValue({ riders: [] });

    renderAdminRoute(adminUser, `${ROUTES.ADMIN}/orders/ord-1`);

    await waitFor(() => {
      expect(
        screen.getByText(
          'No riders are currently available. Please try again when a rider completes their delivery.'
        )
      ).toBeTruthy();
    });
    expect(adminApi.fetchAdminRidersRequest).toHaveBeenCalledWith({ availableOnly: true });
  });
});

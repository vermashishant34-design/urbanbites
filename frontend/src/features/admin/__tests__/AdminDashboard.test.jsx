// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ROLES, ROUTES } from '../../../constants/index.js';
import { RequireAdmin } from '../../auth/components/RequireAdmin.jsx';
import { AuthProvider } from '../../auth/context/AuthContext.jsx';
import * as adminApi from '../api/adminApi.js';
import { AdminDashboardPage } from '../../../routes/admin/AdminDashboardPage.jsx';
import { AdminLayout } from '../../../routes/admin/AdminLayout.jsx';
import { AdminOrderDetailsPage } from '../../../routes/admin/AdminOrderDetailsPage.jsx';
import { AdminOrdersPage } from '../../../routes/admin/AdminOrdersPage.jsx';

const listeners = new Map();
const mockSocket = {
  on: vi.fn((event, cb) => {
    listeners.set(event, cb);
  }),
  off: vi.fn((event) => {
    listeners.delete(event);
  }),
  connect: vi.fn(),
  disconnect: vi.fn(),
};

vi.mock('../../../lib/socket.js', () => ({
  createSocket: vi.fn(() => mockSocket),
}));

vi.mock('../api/adminApi.js', () => ({
  fetchAdminDashboardRequest: vi.fn(),
  fetchAdminOrdersRequest: vi.fn(),
  fetchAdminOrderByIdRequest: vi.fn(),
  updateAdminOrderStatusRequest: vi.fn(),
}));

afterEach(() => {
  cleanup();
  listeners.clear();
  vi.clearAllMocks();
});

const sampleOrder = {
  _id: 'ord-1',
  orderNumber: 'UB-5001',
  createdAt: '2026-12-04T01:00:00.000Z',
  status: 'confirmed',
  statusHistory: [
    { status: 'pending', timestamp: '2026-12-04T01:00:00.000Z' },
    { status: 'confirmed', timestamp: '2026-12-04T01:00:00.000Z' },
  ],
  paymentMethod: 'cod',
  paymentStatus: 'pending',
  user: { fullName: 'Aarav Sharma', email: 'aarav@urbanbites.com', phone: '9876543210' },
  shippingAddress: {
    fullName: 'Aarav Sharma',
    mobile: '9876543210',
    houseNo: 'B-402',
    street: 'MG Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pinCode: '560038',
  },
  items: [{ dishId: 'classic-burger', cartKey: 'classic-burger', name: 'Classic Burger', unitPrice: 149, quantity: 2 }],
  pricing: { subtotal: 298, deliveryFee: 40, taxAmount: 15, discount: 0, total: 353 },
};

function renderAdmin(initialEntry = ROUTES.ADMIN, user = { _id: 'a1', fullName: 'Chef Admin', role: ROLES.ADMIN }) {
  return render(
    <AuthProvider initialUser={user} skipInitialFetch>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route
            path={ROUTES.ADMIN}
            element={
              <RequireAdmin>
                <AdminLayout />
              </RequireAdmin>
            }
          >
            <Route index element={<AdminDashboardPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="orders/:id" element={<AdminOrderDetailsPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('Admin Dashboard & Order Management', () => {
  it('blocks non-admin customers from accessing /admin', () => {
    renderAdmin(ROUTES.ADMIN, { _id: 'c1', fullName: 'Aarav', role: ROLES.CUSTOMER });
    expect(screen.getByRole('heading', { level: 1, name: 'Admin Access Required' })).toBeTruthy();
  });

  it('displays dashboard stats, receives live new-order socket notifications, and updates order status', async () => {
    adminApi.fetchAdminDashboardRequest.mockResolvedValue({
      stats: {
        totalOrders: 1,
        pendingOrders: 0,
        preparingOrders: 0,
        outForDeliveryOrders: 0,
        deliveredOrders: 0,
        totalRevenue: 353,
        todaysRevenue: 353,
      },
      recentOrders: [sampleOrder],
    });
    adminApi.fetchAdminOrdersRequest.mockResolvedValue({ orders: [sampleOrder] });
    adminApi.updateAdminOrderStatusRequest.mockResolvedValue({
      order: { ...sampleOrder, status: 'preparing' },
      allowedNextStatuses: ['ready_for_pickup', 'cancelled'],
    });
    adminApi.fetchAdminOrderByIdRequest.mockResolvedValue({
      order: { ...sampleOrder, status: 'preparing' },
      allowedNextStatuses: ['ready_for_pickup', 'cancelled'],
    });

    renderAdmin(ROUTES.ADMIN);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Restaurant Dashboard' })).toBeTruthy();
    });
    expect(screen.getByText('UB-5001')).toBeTruthy();

    // Simulate live Socket.IO new order notification
    act(() => {
      listeners.get('admin:new_order')?.({ order: { ...sampleOrder, orderNumber: 'UB-5002' } });
    });
    expect(screen.getByText(/New order received: UB-5002/i)).toBeTruthy();

    // Navigate to Order Management
    fireEvent.click(screen.getByRole('link', { name: 'Order Management' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Order Management' })).toBeTruthy();
    });

    fireEvent.click(screen.getAllByRole('button', { name: 'Start Preparing' })[0]);
    await waitFor(() => {
      expect(adminApi.updateAdminOrderStatusRequest).toHaveBeenCalledWith('ord-1', 'preparing');
    });

    // Open Order Details
    fireEvent.click(screen.getAllByRole('link', { name: /Details/i })[0]);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'UB-5001' })).toBeTruthy();
    });
  });

  it('blocks marking an unassigned order Out for Delivery until a rider is assigned', async () => {
    const readyOrder = {
      ...sampleOrder,
      status: 'ready_for_pickup',
      assignedRider: null,
    };
    adminApi.fetchAdminOrdersRequest.mockResolvedValue({
      orders: [readyOrder],
      pagination: { page: 1, totalPages: 1, total: 1 },
    });

    render(
      <MemoryRouter initialEntries={[`${ROUTES.ADMIN}/orders`]}>
        <AuthProvider
          initialUser={{ _id: 'adm-1', fullName: 'Chef Admin', role: ROLES.ADMIN }}
          skipInitialFetch
        >
          <Routes>
            <Route
              path={ROUTES.ADMIN}
              element={
                <RequireAdmin>
                  <AdminLayout />
                </RequireAdmin>
              }
            >
              <Route path="orders" element={<AdminOrdersPage />} />
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText('UB-5001').length).toBeGreaterThan(0);
    });

    const outForDeliveryButtons = screen.getAllByRole('button', { name: 'Out for Delivery' });
    fireEvent.click(outForDeliveryButtons[outForDeliveryButtons.length - 1]);
    expect(
      screen.getByText(
        'Please assign a delivery rider before marking this order as Out for Delivery.'
      )
    ).toBeTruthy();
    expect(adminApi.updateAdminOrderStatusRequest).not.toHaveBeenCalled();
  });
});

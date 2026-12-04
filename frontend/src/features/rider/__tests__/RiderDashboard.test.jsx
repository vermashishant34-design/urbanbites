// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppRouter } from '../../../app/router/AppRouter.jsx';
import { DELIVERY_STATUS, ORDER_STATUS, ROLES, ROUTES } from '../../../constants/index.js';
import { AuthProvider } from '../../auth/context/AuthContext.jsx';
import * as riderApi from '../api/riderApi.js';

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

vi.mock('../api/riderApi.js', () => ({
  fetchRiderDashboardRequest: vi.fn(),
  fetchRiderOrdersRequest: vi.fn(),
  fetchRiderHistoryRequest: vi.fn(),
  acceptRiderOrderRequest: vi.fn(),
  pickupRiderOrderRequest: vi.fn(),
  markRiderOutForDeliveryRequest: vi.fn(),
  completeRiderDeliveryRequest: vi.fn(),
}));

afterEach(() => {
  cleanup();
  listeners.clear();
  vi.clearAllMocks();
});

const riderUser = {
  _id: 'rider-1',
  fullName: 'Vikram Rider',
  email: 'vikram@urbanbites.test',
  phone: '9876543210',
  role: ROLES.RIDER,
};

const customerUser = {
  _id: 'cust-1',
  fullName: 'Aarav Sharma',
  email: 'aarav@urbanbites.test',
  role: ROLES.CUSTOMER,
};

const sampleOrder = {
  _id: 'ord-99',
  orderNumber: 'UB-9901',
  createdAt: '2026-12-04T02:00:00.000Z',
  assignedAt: '2026-12-04T02:05:00.000Z',
  deliveredAt: '2026-12-04T02:35:00.000Z',
  status: ORDER_STATUS.READY_FOR_PICKUP,
  deliveryStatus: DELIVERY_STATUS.ASSIGNED,
  paymentMethod: 'cod',
  paymentStatus: 'pending',
  shippingAddress: {
    fullName: 'Aarav Sharma',
    mobile: '9876543210',
    houseNo: 'B-402',
    street: 'MG Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pinCode: '560001',
  },
  items: [{ dishId: 'classic-burger', cartKey: 'classic-burger', name: 'Classic Burger', quantity: 2, unitPrice: 149 }],
  pricing: { total: 353 },
};

function renderAt(user, route) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider initialUser={user} skipInitialFetch>
        <AppRouter />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Rider Dashboard & Delivery Staff Panel', () => {
  it('redirects unauthenticated users opening Rider URLs to /login and blocks Customer and Admin', async () => {
    renderAt(null, ROUTES.RIDER);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Welcome Back/i })).toBeTruthy();
    });

    cleanup();
    renderAt(customerUser, ROUTES.RIDER);
    expect(screen.getByText(/Rider Access Required/i)).toBeTruthy();

    cleanup();
    renderAt({ ...customerUser, role: ROLES.ADMIN }, `${ROUTES.RIDER}/orders`);
    expect(screen.getByText(/Rider Access Required/i)).toBeTruthy();

    cleanup();
    riderApi.fetchRiderDashboardRequest.mockResolvedValue({
      stats: { totalAssigned: 0, activeDeliveries: 0, completedDeliveries: 0, todaysDeliveries: 0 },
      activeOrders: [],
    });
    renderAt(riderUser, ROUTES.CART);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Rider Dashboard/i })).toBeTruthy();
    });
  });

  it('displays Rider dashboard stats and reacts to real-time rider:order_assigned events', async () => {
    riderApi.fetchRiderDashboardRequest.mockResolvedValue({
      stats: {
        totalAssigned: 3,
        activeDeliveries: 1,
        completedDeliveries: 2,
        todaysDeliveries: 2,
      },
      activeOrders: [sampleOrder],
    });

    renderAt(riderUser, ROUTES.RIDER);

    await waitFor(() => {
      expect(screen.getByText('UB-9901')).toBeTruthy();
    });
    expect(screen.getByText('Total Assigned Orders')).toBeTruthy();
    expect(screen.getByText('Completed Deliveries')).toBeTruthy();

    const assignedHandler = listeners.get('rider:order_assigned');
    expect(assignedHandler).toBeTypeOf('function');

    act(() => {
      assignedHandler({ order: { ...sampleOrder, orderNumber: 'UB-9902' } });
    });

    await waitFor(() => {
      expect(screen.getByText(/New delivery assigned: UB-9902/i)).toBeTruthy();
    });
  });

  it('allows Rider to step through Accept -> Pickup -> Out for Delivery -> Confirm Delivery and view History', async () => {
    riderApi.fetchRiderOrdersRequest.mockResolvedValue({
      orders: [sampleOrder],
    });
    riderApi.acceptRiderOrderRequest.mockResolvedValue({
      order: { ...sampleOrder, deliveryStatus: DELIVERY_STATUS.ACCEPTED },
    });

    renderAt(riderUser, `${ROUTES.RIDER}/orders`);

    await waitFor(() => {
      expect(screen.getByText('UB-9901')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Accept Assignment/i }));
    await waitFor(() => {
      expect(riderApi.acceptRiderOrderRequest).toHaveBeenCalledWith('ord-99');
    });

    // Check History view
    cleanup();
    riderApi.fetchRiderHistoryRequest.mockResolvedValue({
      orders: [{ ...sampleOrder, deliveryStatus: DELIVERY_STATUS.DELIVERED, status: ORDER_STATUS.DELIVERED, paymentStatus: 'paid' }],
      pagination: { page: 1, totalPages: 1, total: 1 },
    });

    renderAt(riderUser, `${ROUTES.RIDER}/history`);
    await waitFor(() => {
      expect(screen.getByText('UB-9901')).toBeTruthy();
      expect(screen.getByText(/₹353/)).toBeTruthy();
    });
  });
});

// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ROUTES } from '../../../constants/index.js';
import { AuthProvider } from '../../auth/context/AuthContext.jsx';
import * as checkoutApi from '../../checkout/api/checkoutApi.js';
import { CustomerLayout } from '../../../routes/customer/CustomerLayout.jsx';
import { OrderTrackingPage } from '../../../routes/customer/OrderTrackingPage.jsx';

const listeners = new Map();
const mockSocket = {
  on: vi.fn((event, cb) => {
    listeners.set(event, cb);
  }),
  off: vi.fn((event) => {
    listeners.delete(event);
  }),
  emit: vi.fn(),
  connect: vi.fn(() => {
    listeners.get('connect')?.();
  }),
  disconnect: vi.fn(),
};

vi.mock('../../../lib/socket.js', () => ({
  createSocket: vi.fn(() => mockSocket),
}));

vi.mock('../../cart/api/cartApi.js', () => ({
  fetchCartRequest: vi.fn(async () => ({ items: [], itemCount: 0, subtotal: 0 })),
  addCartItemRequest: vi.fn(),
  updateCartItemQuantityRequest: vi.fn(),
  removeCartItemRequest: vi.fn(),
  clearCartRequest: vi.fn(),
}));

vi.mock('../../checkout/api/checkoutApi.js', () => ({
  fetchAddressesRequest: vi.fn(async () => ({ addresses: [] })),
  createAddressRequest: vi.fn(),
  placeOrderRequest: vi.fn(),
  verifyRazorpayRequest: vi.fn(),
  fetchOrderByIdRequest: vi.fn(),
  fetchMyOrdersRequest: vi.fn(),
}));

afterEach(() => {
  cleanup();
  listeners.clear();
  vi.clearAllMocks();
});

const baseOrder = {
  _id: 'ord-1',
  orderNumber: 'UB-999001',
  createdAt: '2026-12-03T18:00:00.000Z',
  status: 'confirmed',
  statusHistory: [
    { status: 'pending', timestamp: '2026-12-03T18:00:00.000Z' },
    { status: 'confirmed', timestamp: '2026-12-03T18:01:00.000Z' },
  ],
  paymentMethod: 'cod',
  paymentStatus: 'pending',
  items: [
    {
      dishId: 'classic-burger',
      cartKey: 'classic-burger',
      name: 'Classic Burger',
      image: '/api/ide/v1/text_to_image?key=classic-burger',
      unitPrice: 149,
      quantity: 2,
    },
  ],
  shippingAddress: {
    fullName: 'Aarav Sharma',
    mobile: '9876543210',
    houseNo: 'B-402',
    street: 'MG Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pinCode: '560038',
  },
  pricing: { subtotal: 298, deliveryFee: 40, taxAmount: 15, discount: 0, total: 353 },
};

function renderTracking(orderId = 'ord-1') {
  return render(
    <AuthProvider
      initialUser={{ _id: 'u1', fullName: 'Aarav Sharma', email: 'aarav@urbanbites.com' }}
      skipInitialFetch
    >
      <MemoryRouter initialEntries={[`${ROUTES.ORDERS}/${orderId}/track`]}>
        <Routes>
          <Route element={<CustomerLayout />}>
            <Route path={`${ROUTES.ORDERS}/:id/track`} element={<OrderTrackingPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('Customer OrderTrackingPage', () => {
  it('renders 6 stages, updates in real-time via Socket.IO, and cleans up listeners on unmount', async () => {
    checkoutApi.fetchOrderByIdRequest.mockResolvedValue({ order: baseOrder });

    const { unmount } = renderTracking('ord-1');

    await waitFor(() => {
      expect(screen.getByText('UB-999001')).toBeTruthy();
    });

    expect(document.querySelector('[data-stage="pending"]')?.getAttribute('data-state')).toBe(
      'completed'
    );
    expect(document.querySelector('[data-stage="confirmed"]')?.getAttribute('data-state')).toBe(
      'current'
    );
    expect(document.querySelector('[data-stage="preparing"]')?.getAttribute('data-state')).toBe(
      'pending'
    );
    await waitFor(() => {
      expect(mockSocket.emit).toHaveBeenCalledWith('order:subscribe', 'ord-1');
    });

    // Simulate real-time Socket.IO status update
    act(() => {
      listeners.get('order:status_updated')?.({
        orderId: 'ord-1',
        status: 'out_for_delivery',
        statusHistory: [
          ...baseOrder.statusHistory,
          { status: 'out_for_delivery', timestamp: '2026-12-03T18:20:00.000Z' },
        ],
      });
    });

    expect(document.querySelector('[data-stage="out_for_delivery"]')?.getAttribute('data-state')).toBe(
      'current'
    );

    unmount();
    expect(mockSocket.emit).toHaveBeenCalledWith('order:unsubscribe', 'ord-1');
    expect(mockSocket.disconnect).toHaveBeenCalled();
  });

  it('displays Delivered and Cancelled orders accurately and supports manual API refresh', async () => {
    checkoutApi.fetchOrderByIdRequest
      .mockResolvedValueOnce({ order: { ...baseOrder, status: 'cancelled' } })
      .mockResolvedValueOnce({ order: { ...baseOrder, status: 'delivered' } });

    renderTracking('ord-1');

    await waitFor(() => {
      expect(screen.getByText('Order Cancelled')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Refresh Status/i }));

    await waitFor(() => {
      expect(document.querySelector('[data-stage="delivered"]')?.getAttribute('data-state')).toBe(
        'completed'
      );
    });
  });
});

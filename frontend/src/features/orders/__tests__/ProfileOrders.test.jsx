// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ROUTES } from '../../../constants/index.js';
import { AuthProvider } from '../../auth/context/AuthContext.jsx';
import * as checkoutApi from '../../checkout/api/checkoutApi.js';
import { CustomerLayout } from '../../../routes/customer/CustomerLayout.jsx';
import { MenuPage } from '../../../routes/customer/MenuPage.jsx';
import { OrderConfirmationPage } from '../../../routes/customer/OrderConfirmationPage.jsx';
import { OrderTrackingPage } from '../../../routes/customer/OrderTrackingPage.jsx';
import { ProfilePage } from '../../../routes/customer/ProfilePage.jsx';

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
  vi.clearAllMocks();
});

function renderProfile(initialEntry = ROUTES.PROFILE) {
  return render(
    <AuthProvider
      initialUser={{
        _id: 'u1',
        fullName: 'Aarav Sharma',
        email: 'aarav@urbanbites.com',
        phone: '9876543210',
      }}
      skipInitialFetch
    >
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route element={<CustomerLayout />}>
            <Route path={ROUTES.PROFILE} element={<ProfilePage />} />
            <Route path={ROUTES.ORDERS} element={<ProfilePage defaultSection="orders" />} />
            <Route path={`${ROUTES.ORDERS}/:id`} element={<OrderConfirmationPage />} />
            <Route path={`${ROUTES.ORDERS}/:id/track`} element={<OrderTrackingPage />} />
            <Route path={ROUTES.MENU} element={<MenuPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('Customer Profile — My Orders', () => {
  it('shows empty state with Start Ordering button to Menu when customer has no orders', async () => {
    checkoutApi.fetchMyOrdersRequest.mockResolvedValue({ orders: [] });

    renderProfile(ROUTES.PROFILE);
    fireEvent.click(screen.getByRole('button', { name: 'My Orders' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 3, name: 'No orders yet' })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('link', { name: 'Start Ordering' }));
    expect(screen.getByRole('heading', { level: 2, name: /Our Full Menu/i })).toBeTruthy();
  });

  it('displays orders newest-first with status, View Details, and Track Order for active orders', async () => {
    checkoutApi.fetchMyOrdersRequest.mockResolvedValue({
      orders: [
        {
          _id: 'ord-new',
          orderNumber: 'UB-2002',
          createdAt: '2026-12-03T18:00:00.000Z',
          status: 'confirmed',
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
        },
        {
          _id: 'ord-old',
          orderNumber: 'UB-1001',
          createdAt: '2026-12-01T12:00:00.000Z',
          status: 'delivered',
          paymentMethod: 'cod',
          paymentStatus: 'paid',
          items: [
            {
              dishId: 'margherita-pizza',
              cartKey: 'margherita-pizza',
              name: 'Margherita Pizza',
              image: '/api/ide/v1/text_to_image?key=margherita-pizza',
              unitPrice: 249,
              quantity: 1,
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
          pricing: { subtotal: 249, deliveryFee: 40, taxAmount: 12, discount: 0, total: 301 },
        },
      ],
    });

    renderProfile(ROUTES.ORDERS);

    await waitFor(() => {
      expect(screen.getByText('UB-2002')).toBeTruthy();
    });
    expect(screen.getByText('UB-1001')).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /Track Order/i })).toHaveLength(1);

    // View Details opens saved order snapshot
    fireEvent.click(screen.getAllByRole('link', { name: /View Details/i })[0]);
    expect(screen.getByRole('heading', { level: 1, name: 'Order Details' })).toBeTruthy();
    expect(screen.getByText('UB-2002')).toBeTruthy();

    // Track Order navigates to tracking page
    fireEvent.click(screen.getByRole('link', { name: /Track Order/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Track Order' })).toBeTruthy();
    });
    expect(screen.getByText('Confirmed')).toBeTruthy();
  });

  it('wraps long food names and keeps account navigation constrained with min-w-0', async () => {
    checkoutApi.fetchMyOrdersRequest.mockResolvedValue({
      orders: [
        {
          _id: 'ord-long',
          orderNumber: 'UB-LONG-01',
          createdAt: '2026-12-03T12:00:00.000Z',
          status: 'confirmed',
          paymentMethod: 'cod',
          paymentStatus: 'pending',
          items: [
            {
              dishId: 'classic-burger',
              name: 'Smoky Double Cheeseburger With Extra Caramelized Onions & Truffle Mayo',
              quantity: 2,
              unitPrice: 219,
            },
          ],
          pricing: { subtotal: 438, deliveryFee: 40, taxAmount: 22, discount: 0, total: 500 },
        },
      ],
    });

    renderProfile(ROUTES.ORDERS);

    const nav = screen.getByRole('navigation', { name: /Account sections/i });
    expect(nav.className).toContain('w-full');
    expect(nav.className).toContain('min-w-0');

    await waitFor(() => {
      expect(screen.getByText(/Smoky Double Cheeseburger With Extra Caramelized Onions/i)).toBeTruthy();
    });
    const foodText = screen.getByText(/Smoky Double Cheeseburger With Extra Caramelized Onions/i);
    expect(foodText.className).toContain('break-words');
    expect(foodText.className).not.toContain('truncate');
  });
});

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ROUTES } from '../../../constants/index.js';
import { AuthProvider } from '../../auth/context/AuthContext.jsx';
import * as cartApi from '../../cart/api/cartApi.js';
import * as checkoutApi from '../api/checkoutApi.js';
import { CheckoutPage } from '../../../routes/customer/CheckoutPage.jsx';
import { CustomerLayout } from '../../../routes/customer/CustomerLayout.jsx';
import { OrderConfirmationPage } from '../../../routes/customer/OrderConfirmationPage.jsx';

let mockCartItems = [];

vi.mock('../../cart/api/cartApi.js', () => ({
  fetchCartRequest: vi.fn(async () => ({
    items: mockCartItems,
    itemCount: mockCartItems.reduce((s, i) => s + i.quantity, 0),
    subtotal: mockCartItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0),
  })),
  addCartItemRequest: vi.fn(),
  updateCartItemQuantityRequest: vi.fn(),
  removeCartItemRequest: vi.fn(),
  clearCartRequest: vi.fn(),
}));

vi.mock('../api/checkoutApi.js', () => ({
  fetchAddressesRequest: vi.fn(async () => ({ addresses: [] })),
  createAddressRequest: vi.fn(),
  placeOrderRequest: vi.fn(),
  verifyRazorpayRequest: vi.fn(),
  fetchOrderByIdRequest: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderCheckout(items) {
  mockCartItems = items;
  return render(
    <AuthProvider
      initialUser={{
        _id: 'u1',
        fullName: 'Aarav Sharma',
        phone: '9876543210',
        email: 'aarav@urbanbites.com',
      }}
      skipInitialFetch
    >
      <MemoryRouter initialEntries={[ROUTES.CHECKOUT]}>
        <Routes>
          <Route element={<CustomerLayout />}>
            <Route path={ROUTES.CHECKOUT} element={<CheckoutPage />} />
            <Route path={`${ROUTES.ORDERS}/:id`} element={<OrderConfirmationPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('Customer CheckoutPage', () => {
  it('shows empty cart state when cart has no items', async () => {
    renderCheckout([]);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Your cart is empty' })).toBeTruthy();
    });
  });

  it('validates new address fields and places COD order with saved address', async () => {
    checkoutApi.fetchAddressesRequest.mockResolvedValue({
      addresses: [
        {
          _id: 'addr-1',
          fullName: 'Aarav Sharma',
          mobile: '9876543210',
          houseNo: 'B-402',
          street: 'MG Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          pinCode: '560038',
        },
      ],
    });
    checkoutApi.placeOrderRequest.mockResolvedValue({
      order: {
        _id: 'ord-1',
        orderNumber: 'UB-123456-ABC',
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        pricing: { subtotal: 298, deliveryFee: 40, taxAmount: 15, discount: 0, total: 353 },
        shippingAddress: {
          fullName: 'Aarav Sharma',
          houseNo: 'B-402',
          street: 'MG Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          pinCode: '560038',
        },
      },
    });

    renderCheckout([
      {
        dishId: 'classic-burger',
        cartKey: 'classic-burger',
        name: 'Classic Burger',
        image: '/api/ide/v1/text_to_image?key=classic-burger',
        unitPrice: 149,
        quantity: 2,
      },
    ]);

    await waitFor(() => {
      expect(screen.getByTestId('checkout-total').textContent).toBe('₹353');
    });

    // Switch to new address: verify user name, mobile & email are pre-filled, and submit to check remaining required fields
    fireEvent.click(screen.getByRole('button', { name: /Add New Address/i }));
    expect(screen.getByLabelText('Full Name').value).toBe('Aarav Sharma');
    expect(screen.getByLabelText('Mobile Number').value).toBe('9876543210');
    expect(screen.getByLabelText('Email Address').value).toBe('aarav@urbanbites.com');
    fireEvent.click(screen.getByRole('button', { name: /Place Order — ₹353/i }));
    expect(screen.getByText('House / Flat number is required.')).toBeTruthy();

    // Switch back to saved address and place COD order
    fireEvent.click(screen.getByRole('button', { name: /Use Saved Address/i }));
    mockCartItems = [];
    fireEvent.click(screen.getByRole('button', { name: /Place Order — ₹353/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Order Confirmed!' })).toBeTruthy();
    });
    expect(screen.getByText('UB-123456-ABC')).toBeTruthy();
    expect(cartApi.fetchCartRequest).toHaveBeenCalled();
  });

  it('displays error and preserves cart when Razorpay is not configured', async () => {
    checkoutApi.fetchAddressesRequest.mockResolvedValue({
      addresses: [
        {
          _id: 'addr-1',
          fullName: 'Aarav Sharma',
          mobile: '9876543210',
          houseNo: 'B-402',
          street: 'MG Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          pinCode: '560038',
        },
      ],
    });
    checkoutApi.placeOrderRequest.mockRejectedValue({
      response: {
        status: 501,
        data: { message: 'Razorpay online payment is not configured on the server yet.' },
      },
    });

    renderCheckout([
      {
        dishId: 'classic-burger',
        cartKey: 'classic-burger',
        name: 'Classic Burger',
        image: '/api/ide/v1/text_to_image?key=classic-burger',
        unitPrice: 149,
        quantity: 1,
      },
    ]);

    await waitFor(() => {
      expect(screen.getByText('Online Payment (Razorpay)')).toBeTruthy();
    });

    fireEvent.click(screen.getByLabelText(/Online Payment \(Razorpay\)/i));
    fireEvent.click(screen.getByRole('button', { name: /Place Order/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Razorpay online payment is not configured');
    });
    expect(screen.getByRole('button', { name: 'Cart, 1 items' })).toBeTruthy();
  });
});

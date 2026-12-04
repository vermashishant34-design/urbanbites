// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ROUTES } from '../../../constants/index.js';
import { AuthProvider } from '../../auth/context/AuthContext.jsx';
import { CartPage } from '../../../routes/customer/CartPage.jsx';
import { CustomerLayout } from '../../../routes/customer/CustomerLayout.jsx';
import * as cartApi from '../api/cartApi.js';

let mockCartState = [];

function buildMockResponse() {
  const itemCount = mockCartState.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = mockCartState.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  return { items: mockCartState.map((i) => ({ ...i })), itemCount, subtotal };
}

vi.mock('../api/cartApi.js', () => ({
  fetchCartRequest: vi.fn(async () => buildMockResponse()),
  addCartItemRequest: vi.fn(async () => buildMockResponse()),
  updateCartItemQuantityRequest: vi.fn(async ({ cartKey, quantity }) => {
    mockCartState = mockCartState.map((i) =>
      i.cartKey === cartKey ? { ...i, quantity } : i
    );
    return buildMockResponse();
  }),
  removeCartItemRequest: vi.fn(async (cartKey) => {
    mockCartState = mockCartState.filter((i) => i.cartKey !== cartKey);
    return buildMockResponse();
  }),
  clearCartRequest: vi.fn(async () => {
    mockCartState = [];
    return buildMockResponse();
  }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderCart(initialItems) {
  mockCartState = initialItems.map((i) => ({ ...i }));
  return render(
    <AuthProvider
      initialUser={{ _id: 'u1', fullName: 'Aarav Sharma', email: 'aarav@urbanbites.com' }}
      skipInitialFetch
    >
      <MemoryRouter initialEntries={[ROUTES.CART]}>
        <Routes>
          <Route element={<CustomerLayout />}>
            <Route path={ROUTES.CART} element={<CartPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('Customer CartPage quantity & removal controls', () => {
  it('increases quantity to 3, decreases to 2, disables minus at 1, and updates totals', async () => {
    renderCart([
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
      expect(screen.getByTestId('cart-qty-classic-burger').textContent).toBe('1');
    });

    const decBtn = screen.getByRole('button', { name: 'Decrease quantity of Classic Burger' });
    const incBtn = screen.getByRole('button', { name: 'Increase quantity of Classic Burger' });

    expect(decBtn.disabled).toBe(true);
    expect(screen.getByTestId('cart-total').textContent).toBe('₹149');

    fireEvent.click(incBtn);
    await waitFor(() => {
      expect(screen.getByTestId('cart-qty-classic-burger').textContent).toBe('2');
    });
    fireEvent.click(incBtn);
    await waitFor(() => {
      expect(screen.getByTestId('cart-qty-classic-burger').textContent).toBe('3');
    });
    expect(screen.getByTestId('cart-total').textContent).toBe('₹447');
    expect(screen.getByRole('button', { name: 'Cart, 3 items' })).toBeTruthy();

    fireEvent.click(decBtn);
    await waitFor(() => {
      expect(screen.getByTestId('cart-qty-classic-burger').textContent).toBe('2');
    });
    expect(screen.getByTestId('cart-total').textContent).toBe('₹298');
    expect(cartApi.updateCartItemQuantityRequest).toHaveBeenCalledTimes(3);
  });

  it('removes one item when multiple exist and shows empty state after removing the final item', async () => {
    renderCart([
      {
        dishId: 'classic-burger',
        cartKey: 'classic-burger',
        name: 'Classic Burger',
        image: '/api/ide/v1/text_to_image?key=classic-burger',
        unitPrice: 149,
        quantity: 1,
      },
      {
        dishId: 'margherita-pizza',
        cartKey: 'margherita-pizza',
        name: 'Margherita Pizza',
        image: '/api/ide/v1/text_to_image?key=margherita-pizza',
        unitPrice: 249,
        quantity: 1,
      },
    ]);

    await waitFor(() => {
      expect(screen.getByTestId('cart-total').textContent).toBe('₹398');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Remove Classic Burger from cart' }));
    await waitFor(() => {
      expect(screen.queryByText('Classic Burger')).toBeNull();
    });
    expect(screen.getByTestId('cart-total').textContent).toBe('₹249');

    fireEvent.click(screen.getByRole('button', { name: 'Remove Margherita Pizza from cart' }));
    await waitFor(() => {
      expect(screen.getByText('Your cart is currently empty.')).toBeTruthy();
    });
    expect(screen.getByRole('button', { name: 'Cart, 0 items' })).toBeTruthy();
  });

  it('applies and removes a coupon code inside the Order Summary', async () => {
    renderCart([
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
      expect(screen.getByTestId('cart-total').textContent).toBe('₹149');
    });

    const couponInput = screen.getByLabelText('Coupon code');
    fireEvent.change(couponInput, { target: { value: 'BADCODE' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByRole('alert').textContent).toContain('Invalid coupon code');

    fireEvent.change(couponInput, { target: { value: 'WELCOME50' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByTestId('cart-total').textContent).toBe('₹74');

    fireEvent.click(screen.getByRole('button', { name: 'Remove coupon' }));
    expect(screen.getByTestId('cart-total').textContent).toBe('₹149');
  });
});

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ROUTES } from '../../../constants/index.js';
import { CartPage } from '../../../routes/customer/CartPage.jsx';
import { CustomerLayout } from '../../../routes/customer/CustomerLayout.jsx';
import { FoodDetailsPage } from '../../../routes/customer/FoodDetailsPage.jsx';
import { ForgotPasswordPage } from '../../../routes/customer/ForgotPasswordPage.jsx';
import { HomePage } from '../../../routes/customer/HomePage.jsx';
import { LoginPage } from '../../../routes/customer/LoginPage.jsx';
import { MenuPage } from '../../../routes/customer/MenuPage.jsx';
import { SignUpPage } from '../../../routes/customer/SignUpPage.jsx';
import * as authApi from '../api/authApi.js';
import { AuthProvider } from '../context/AuthContext.jsx';
import { clearPendingCartItem, getPendingCartItem } from '../utils/pendingCart.js';
import * as cartApi from '../../cart/api/cartApi.js';

vi.mock('../api/authApi.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    signupRequest: vi.fn(),
    loginRequest: vi.fn(),
    logoutRequest: vi.fn(async () => {}),
    getMeRequest: vi.fn(),
    refreshSessionRequest: vi.fn(),
  };
});

vi.mock('../../cart/api/cartApi.js', () => ({
  fetchCartRequest: vi.fn(async () => ({ items: [], itemCount: 0, subtotal: 0 })),
  addCartItemRequest: vi.fn(async ({ dishId, quantity }) => ({
    items: [
      {
        dishId,
        cartKey: dishId,
        name: 'Classic Burger',
        image: '/api/ide/v1/text_to_image?key=classic-burger',
        unitPrice: 149,
        quantity,
      },
    ],
    itemCount: quantity,
    subtotal: 149 * quantity,
  })),
  clearCartRequest: vi.fn(async () => ({ items: [], itemCount: 0, subtotal: 0 })),
}));

afterEach(() => {
  cleanup();
  clearPendingCartItem();
  vi.clearAllMocks();
});

function renderApp(initialEntry = '/food/classic-burger', initialUser = null) {
  return render(
    <AuthProvider initialUser={initialUser} skipInitialFetch>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route element={<CustomerLayout />}>
            <Route path={ROUTES.HOME} element={<HomePage />} />
            <Route path={ROUTES.MENU} element={<MenuPage />} />
            <Route path={ROUTES.FOOD_DETAILS} element={<FoodDetailsPage />} />
            <Route path={ROUTES.SIGNUP} element={<SignUpPage />} />
            <Route path={ROUTES.LOGIN} element={<LoginPage />} />
            <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
            <Route path={ROUTES.CART} element={<CartPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('Customer Authentication & Pending Cart Flow', () => {
  it('redirects guest to /signup on Add to Cart, preserves pending item, and restores it to /cart after signup without duplicating', async () => {
    authApi.signupRequest.mockResolvedValue({
      user: { _id: 'u1', fullName: 'Aarav Sharma', email: 'aarav@urbanbites.com' },
    });

    renderApp('/food/classic-burger');

    // Increase quantity to 2 and click Add to Cart as guest
    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity' }));
    fireEvent.click(screen.getByRole('button', { name: /Add to Cart/i }));

    // Redirected to /signup with explanation and pending item saved
    expect(screen.getByRole('heading', { level: 1, name: 'Create Your Account' })).toBeTruthy();
    expect(screen.getByText(/Create an account or log in to add items to your cart\./i)).toBeTruthy();
    expect(cartApi.addCartItemRequest).not.toHaveBeenCalled();
    expect(getPendingCartItem()).toEqual({
      dishId: 'classic-burger',
      dishName: 'Classic Burger',
      quantity: 2,
      customizations: null,
    });

    // Fill out Sign Up form
    fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'Aarav Sharma' } });
    fireEvent.change(screen.getByLabelText('Email Address'), {
      target: { value: 'aarav@urbanbites.com' },
    });
    fireEvent.change(screen.getByLabelText('Phone Number'), { target: { value: '+91 98765 43210' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Password123' } });
    fireEvent.change(screen.getByLabelText('Confirm Password'), {
      target: { value: 'Password123' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Your Cart' })).toBeTruthy();
    });

    expect(cartApi.addCartItemRequest).toHaveBeenCalledTimes(1);
    expect(cartApi.addCartItemRequest).toHaveBeenCalledWith({
      dishId: 'classic-burger',
      quantity: 2,
      customizations: null,
    });
    expect(getPendingCartItem()).toBeNull();
    expect(screen.getByText('Classic Burger')).toBeTruthy();
    expect(screen.getByText(/Unit Price: ₹149/i)).toBeTruthy();
    expect(screen.getByText(/Subtotal: ₹298/i)).toBeTruthy();
    expect(screen.getByTestId('cart-qty-classic-burger').textContent).toBe('2');
    expect(screen.getByRole('button', { name: 'Cart, 2 items' })).toBeTruthy();
  });

  it('allows guest to switch from Sign Up to Login and restores pending item after login', async () => {
    authApi.loginRequest.mockResolvedValue({
      user: { _id: 'u1', fullName: 'Aarav Sharma', email: 'aarav@urbanbites.com' },
    });

    renderApp('/food/classic-burger');

    fireEvent.click(screen.getByRole('button', { name: /Add to Cart/i }));
    expect(screen.getByRole('heading', { level: 1, name: 'Create Your Account' })).toBeTruthy();

    fireEvent.click(screen.getByRole('link', { name: 'Login' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Welcome Back' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Email Address'), {
      target: { value: 'aarav@urbanbites.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Password123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Your Cart' })).toBeTruthy();
    });

    expect(cartApi.addCartItemRequest).toHaveBeenCalledTimes(1);
    expect(getPendingCartItem()).toBeNull();
  });

  it('does not clear pending item or add to cart when authentication fails', async () => {
    authApi.loginRequest.mockRejectedValue({
      response: { data: { message: 'Invalid email or password' } },
    });

    renderApp('/food/classic-burger');
    fireEvent.click(screen.getByRole('button', { name: /Add to Cart/i }));
    fireEvent.click(screen.getByRole('link', { name: 'Login' }));

    fireEvent.change(screen.getByLabelText('Email Address'), {
      target: { value: 'aarav@urbanbites.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'WrongPass1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Invalid email or password');
    });

    expect(cartApi.addCartItemRequest).not.toHaveBeenCalled();
    expect(getPendingCartItem()?.dishId).toBe('classic-burger');
  });

  it('toggles password visibility and header profile menu for logged-out and logged-in users', async () => {
    renderApp(ROUTES.SIGNUP);

    const passwordInput = screen.getByLabelText('Password');
    expect(passwordInput.type).toBe('password');
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(passwordInput.type).toBe('text');

    fireEvent.click(screen.getByRole('button', { name: 'Your account' }));
    expect(screen.getByRole('menuitem', { name: 'Login' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Create Account' })).toBeTruthy();
  });

  it('redirects unauthenticated users directly to /signup when clicking Add on Menu or Home products', () => {
    renderApp(ROUTES.MENU);
    fireEvent.click(screen.getAllByRole('button', { name: /^Add$/i })[0]);
    expect(screen.getByRole('heading', { level: 1, name: 'Create Your Account' })).toBeTruthy();
    expect(getPendingCartItem()?.dishId).toBe('classic-burger');

    cleanup();
    clearPendingCartItem();

    renderApp(ROUTES.HOME);
    fireEvent.click(screen.getAllByRole('button', { name: /^Add$/i })[0]);
    expect(screen.getByRole('heading', { level: 1, name: 'Create Your Account' })).toBeTruthy();
    expect(getPendingCartItem()?.dishId).toBe('classic-burger');
  });
});

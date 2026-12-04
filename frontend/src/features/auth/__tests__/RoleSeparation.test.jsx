// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppRouter } from '../../../app/router/AppRouter.jsx';
import { ROLES, ROUTES } from '../../../constants/index.js';
import * as cartApi from '../../cart/api/cartApi.js';
import * as checkoutApi from '../../checkout/api/checkoutApi.js';
import { AuthProvider } from '../context/AuthContext.jsx';

vi.mock('../../cart/api/cartApi.js', () => ({
  fetchCartRequest: vi.fn().mockResolvedValue({ items: [] }),
  addCartItemRequest: vi.fn(),
  updateCartItemQuantityRequest: vi.fn(),
  removeCartItemRequest: vi.fn(),
}));

vi.mock('../../checkout/api/checkoutApi.js', () => ({
  fetchAddressesRequest: vi.fn().mockResolvedValue({ addresses: [] }),
  createAddressRequest: vi.fn(),
  placeOrderRequest: vi.fn(),
  fetchMyOrdersRequest: vi.fn().mockResolvedValue({ orders: [] }),
  fetchOrderByIdRequest: vi.fn(),
}));

vi.mock('../../admin/api/adminApi.js', () => ({
  fetchAdminDashboardRequest: vi.fn().mockResolvedValue({
    stats: {
      totalOrders: 0,
      pendingOrders: 0,
      preparingOrders: 0,
      outForDeliveryOrders: 0,
      deliveredOrders: 0,
      totalRevenue: 0,
      todayRevenue: 0,
    },
    recentOrders: [],
  }),
  fetchAdminOrdersRequest: vi.fn().mockResolvedValue({ orders: [] }),
  fetchAdminOrderByIdRequest: vi.fn(),
  updateAdminOrderStatusRequest: vi.fn(),
}));

vi.mock('../../../lib/socket.js', () => ({
  createSocket: vi.fn(() => ({
    on: vi.fn(),
    off: vi.fn(),
    connect: vi.fn(),
    disconnect: vi.fn(),
  })),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const adminUser = {
  _id: 'admin-1',
  fullName: 'Urban Bites Admin',
  email: 'admin@urbanbites.test',
  phone: '9999999999',
  role: ROLES.ADMIN,
};

const customerUser = {
  _id: 'cust-1',
  fullName: 'Aarav Sharma',
  email: 'aarav@urbanbites.test',
  phone: '9876543210',
  role: ROLES.CUSTOMER,
};

function renderWithRole(user, initialRoute) {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthProvider initialUser={user} skipInitialFetch>
        <AppRouter />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Admin and Customer Role Separation', () => {
  it('redirects Admin away from /cart to /admin without fetching customer cart', async () => {
    renderWithRole(adminUser, ROUTES.CART);

    await waitFor(() => {
      expect(screen.getByText(/Admin Portal/i)).toBeTruthy();
    });
    expect(cartApi.fetchCartRequest).not.toHaveBeenCalled();
  });

  it('redirects Admin away from /profile to /admin', async () => {
    renderWithRole(adminUser, ROUTES.PROFILE);

    await waitFor(() => {
      expect(screen.getByText(/Admin Portal/i)).toBeTruthy();
    });
    expect(checkoutApi.fetchMyOrdersRequest).not.toHaveBeenCalled();
  });

  it('allows Customer to access /cart and /profile', async () => {
    renderWithRole(customerUser, ROUTES.CART);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Your Cart/i })).toBeTruthy();
    });
    expect(cartApi.fetchCartRequest).toHaveBeenCalledTimes(1);

    cleanup();
    renderWithRole(customerUser, ROUTES.PROFILE);

    await waitFor(() => {
      expect(screen.getByText('Aarav Sharma')).toBeTruthy();
    });
  });

  it('shows Admin Session menu in SiteHeader for Admin without customer links', async () => {
    renderWithRole(adminUser, ROUTES.HOME);

    expect(cartApi.fetchCartRequest).not.toHaveBeenCalled();

    const accountBtn = screen.getByRole('button', { name: /Your account/i });
    fireEvent.click(accountBtn);

    expect(screen.getByText(/Admin Session/i)).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: /Go to Admin Panel/i })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: /Logout/i })).toBeTruthy();
    expect(screen.queryByRole('menuitem', { name: /My Profile/i })).toBeNull();
    expect(screen.queryByRole('menuitem', { name: /My Orders/i })).toBeNull();
    expect(screen.queryByRole('menuitem', { name: /My Cart/i })).toBeNull();
  });

  it('shows normal Customer account menu in SiteHeader for Customer', async () => {
    renderWithRole(customerUser, ROUTES.HOME);

    await waitFor(() => {
      expect(cartApi.fetchCartRequest).toHaveBeenCalledTimes(1);
    });

    const accountBtn = screen.getByRole('button', { name: /Your account/i });
    fireEvent.click(accountBtn);

    expect(screen.getByRole('menuitem', { name: /My Profile/i })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: /My Orders/i })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: /My Cart/i })).toBeTruthy();
    expect(screen.queryByText(/Admin Session/i)).toBeNull();
  });
});

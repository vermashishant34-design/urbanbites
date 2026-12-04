// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ROUTES } from '../../../constants/index.js';
import { AuthProvider } from '../../auth/context/AuthContext.jsx';
import * as cartApi from '../../cart/api/cartApi.js';
import { CustomerLayout } from '../../../routes/customer/CustomerLayout.jsx';
import { FoodDetailsPage } from '../../../routes/customer/FoodDetailsPage.jsx';
import { HomePage } from '../../../routes/customer/HomePage.jsx';
import { MenuPage } from '../../../routes/customer/MenuPage.jsx';
import { FoodCustomization } from '../components/FoodCustomization.jsx';
import { calculateCustomizedUnitPrice } from '../utils/foodDetailsHelpers.js';

vi.mock('../../cart/api/cartApi.js', () => ({
  fetchCartRequest: vi.fn(async () => ({ items: [], itemCount: 0, subtotal: 0 })),
  addCartItemRequest: vi.fn(async ({ dishId, quantity }) => ({
    items: [{ dishId, cartKey: dishId, name: 'Classic Burger', unitPrice: 149, quantity }],
    itemCount: quantity,
    subtotal: 149 * quantity,
  })),
  clearCartRequest: vi.fn(async () => ({ items: [], itemCount: 0, subtotal: 0 })),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderRoutes(initialEntry = ROUTES.MENU, initialUser = null) {
  return render(
    <AuthProvider initialUser={initialUser} skipInitialFetch>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route element={<CustomerLayout />}>
            <Route path={ROUTES.HOME} element={<HomePage />} />
            <Route path={ROUTES.MENU} element={<MenuPage />} />
            <Route path={ROUTES.FOOD_DETAILS} element={<FoodDetailsPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('Customer FoodDetailsPage', () => {
  it('navigates from a Menu food card to its Food Details page and renders breadcrumb and related dishes', () => {
    renderRoutes(ROUTES.MENU);

    fireEvent.click(screen.getByRole('link', { name: 'Classic Burger' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Classic Burger' })).toBeTruthy();

    const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(within(breadcrumb).getByRole('link', { name: 'Home' })).toBeTruthy();
    expect(within(breadcrumb).getByRole('link', { name: 'Menu' })).toBeTruthy();
    expect(within(breadcrumb).getByText('Burgers')).toBeTruthy();

    const relatedSection = screen.getByRole('region', { name: 'You May Also Like' });
    expect(within(relatedSection).getAllByRole('heading', { level: 3 })).toHaveLength(4);
  });

  it('enforces minimum quantity of 1, adds selected quantity to cart when authenticated, and preserves cart state back to Menu', async () => {
    renderRoutes('/food/classic-burger', {
      _id: 'user-1',
      fullName: 'Aarav Sharma',
      email: 'aarav@urbanbites.com',
    });

    const decrease = screen.getByRole('button', { name: 'Decrease quantity' });
    const increase = screen.getByRole('button', { name: 'Increase quantity' });
    expect(decrease.disabled).toBe(true);
    expect(screen.getByTestId('quantity-value').textContent).toBe('1');

    fireEvent.click(increase);
    fireEvent.click(increase);
    expect(screen.getByTestId('quantity-value').textContent).toBe('3');
    expect(decrease.disabled).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: /Add to Cart — ₹447/i }));

    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toContain('Added 3 × Classic Burger to your cart.');
      expect(screen.getByRole('button', { name: 'Cart, 3 items' })).toBeTruthy();
    });
    expect(cartApi.addCartItemRequest).toHaveBeenCalledWith({
      dishId: 'classic-burger',
      quantity: 3,
      customizations: null,
    });

    fireEvent.click(screen.getByRole('link', { name: /Back to Menu/i }));
    expect(screen.getByRole('heading', { level: 2, name: /Our Full Menu/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cart, 3 items' })).toBeTruthy();
  });

  it('displays a not-found state with a working Back to Menu link for invalid food IDs', () => {
    renderRoutes('/food/does-not-exist');

    expect(screen.getByRole('heading', { level: 1, name: 'Dish not found' })).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: /Back to Menu/i }));
    expect(screen.getByRole('heading', { level: 2, name: /Our Full Menu/i })).toBeTruthy();
  });

  it('navigates to another dish when clicking a related dish card and resets quantity', () => {
    renderRoutes('/food/classic-burger');

    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity' }));
    expect(screen.getByTestId('quantity-value').textContent).toBe('2');

    const relatedSection = screen.getByRole('region', { name: 'You May Also Like' });
    const firstRelatedLink = within(relatedSection).getAllByRole('link')[0];
    fireEvent.click(firstRelatedLink);

    expect(screen.getByTestId('quantity-value').textContent).toBe('1');
  });

  it('calculates customized pricing and renders customization options when provided', () => {
    const customizations = [
      {
        id: 'size',
        label: 'Size',
        type: 'single',
        options: [
          { id: 'regular', label: 'Regular', priceDelta: 0 },
          { id: 'large', label: 'Large', priceDelta: 60 },
        ],
      },
      {
        id: 'addons',
        label: 'Add-ons',
        type: 'multiple',
        options: [{ id: 'cheese', label: 'Extra Cheese', priceDelta: 40 }],
      },
    ];

    expect(
      calculateCustomizedUnitPrice(149, customizations, { size: 'large', addons: ['cheese'] })
    ).toBe(249);

    render(
      <FoodCustomization
        customizations={customizations}
        selected={{ size: 'regular', addons: [] }}
        onChange={() => {}}
      />
    );
    expect(screen.getByRole('button', { name: /Large \(\+₹60\)/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Extra Cheese \(\+₹40\)/i })).toBeTruthy();
  });
});

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ROUTES } from '../../../constants/index.js';
import { AuthProvider } from '../../auth/context/AuthContext.jsx';
import { CustomerLayout } from '../../../routes/customer/CustomerLayout.jsx';
import { HomePage } from '../../../routes/customer/HomePage.jsx';
import { MenuPage } from '../../../routes/customer/MenuPage.jsx';
import { menuDishes } from '../data/menuData.js';

vi.mock('../../cart/api/cartApi.js', () => {
  let count = 0;
  return {
    fetchCartRequest: vi.fn(async () => {
      count = 0;
      return { items: [], itemCount: 0, subtotal: 0 };
    }),
    addCartItemRequest: vi.fn(async ({ dishId, quantity = 1 }) => {
      count += quantity;
      return {
        items: [{ dishId, cartKey: dishId, name: dishId, unitPrice: 149, quantity: count }],
        itemCount: count,
        subtotal: 149 * count,
      };
    }),
    clearCartRequest: vi.fn(async () => ({ items: [], itemCount: 0, subtotal: 0 })),
  };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderAt(initialEntry = ROUTES.MENU, initialUser = null) {
  return render(
    <AuthProvider initialUser={initialUser} skipInitialFetch>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route element={<CustomerLayout />}>
            <Route path={ROUTES.HOME} element={<HomePage />} />
            <Route path={ROUTES.MENU} element={<MenuPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('Customer MenuPage', () => {
  it('renders menu heading, filters, and all dishes by default', () => {
    renderAt(ROUTES.MENU);

    expect(screen.getByRole('heading', { level: 2, name: /Our Full Menu/i })).toBeTruthy();
    expect(screen.getByLabelText('Search dishes')).toBeTruthy();
    expect(screen.getByText(`${menuDishes.length} dishes`)).toBeTruthy();
  });

  it('combines search, category, and Veg/Non-Veg filters and shows empty state when unmatched', () => {
    renderAt(ROUTES.MENU);

    const categoryNav = screen.getByRole('navigation', { name: 'Menu categories' });
    fireEvent.click(within(categoryNav).getByRole('button', { name: 'Pizza' }));
    expect(screen.getByText('2 dishes')).toBeTruthy();

    const dietaryGroup = screen.getByRole('group', { name: 'Dietary preference' });
    fireEvent.click(within(dietaryGroup).getByRole('button', { name: 'Veg' }));
    expect(screen.getByText('1 dish')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'Margherita Pizza' })).toBeTruthy();

    const searchInput = screen.getByLabelText('Search dishes');
    fireEvent.change(searchInput, { target: { value: 'nonexistent-dish-xyz' } });
    expect(screen.getByRole('heading', { level: 2, name: 'No dishes found' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Reset all filters' }));
    expect(screen.getByText(`${menuDishes.length} dishes`)).toBeTruthy();
  });

  it('sorts dishes by price ascending, price descending, and rating', () => {
    renderAt(ROUTES.MENU);

    const sortSelect = screen.getByLabelText('Sort dishes');
    const getFirstTitle = () => screen.getAllByRole('heading', { level: 3 })[0].textContent;

    fireEvent.change(sortSelect, { target: { value: 'price-asc' } });
    expect(getFirstTitle()).toBe('Iced Lime Cola');

    fireEvent.change(sortSelect, { target: { value: 'price-desc' } });
    expect(getFirstTitle()).toBe('Pepperoni & Basil Pizza');

    fireEvent.change(sortSelect, { target: { value: 'rating' } });
    expect(getFirstTitle()).toBe('Classic Burger');
  });

  it('toggles dish favorites, updates the cart badge, and preserves cart state across navigation', async () => {
    renderAt(ROUTES.MENU, { _id: 'u1', fullName: 'Test User', email: 'test@urbanbites.com' });

    expect(screen.getByRole('button', { name: 'Cart, 0 items' })).toBeTruthy();

    const favButton = screen.getByRole('button', { name: 'Add Classic Burger to favorites' });
    fireEvent.click(favButton);
    expect(
      screen.getByRole('button', { name: 'Remove Classic Burger from favorites' }).getAttribute(
        'aria-pressed'
      )
    ).toBe('true');

    const addButtons = screen.getAllByRole('button', { name: /^Add$/i });
    fireEvent.click(addButtons[0]);
    fireEvent.click(addButtons[1]);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Cart, 2 items' })).toBeTruthy();
    });

    const primaryNav = screen.getByRole('navigation', { name: 'Primary' });
    fireEvent.click(within(primaryNav).getByRole('link', { name: 'Home' }));
    expect(screen.getByRole('button', { name: 'Cart, 2 items' })).toBeTruthy();

    fireEvent.click(within(primaryNav).getByRole('link', { name: 'Menu' }));
    expect(screen.getByRole('heading', { level: 2, name: /Our Full Menu/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cart, 2 items' })).toBeTruthy();
  });
});

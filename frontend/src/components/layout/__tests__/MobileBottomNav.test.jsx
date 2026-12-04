// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';

import { ROUTES } from '../../../constants/index.js';
import { MobileBottomNav } from '../MobileBottomNav.jsx';

afterEach(() => {
  cleanup();
});

describe('MobileBottomNav', () => {
  it('renders Home, Menu, Orders, Cart, and Profile links with active route highlighting', () => {
    render(
      <MemoryRouter initialEntries={[ROUTES.MENU]}>
        <MobileBottomNav cartCount={3} />
      </MemoryRouter>
    );

    const nav = screen.getByRole('navigation', { name: /Mobile bottom navigation/i });
    expect(nav.className).toContain('md:hidden');
    expect(nav.className).toContain('fixed');

    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('href')).toBe(ROUTES.HOME);
    const menuLink = screen.getByRole('link', { name: 'Menu' });
    expect(menuLink.getAttribute('href')).toBe(ROUTES.MENU);
    expect(menuLink.getAttribute('aria-current')).toBe('page');

    expect(screen.getByRole('link', { name: 'Orders' }).getAttribute('href')).toBe(ROUTES.ORDERS);
    expect(screen.getByRole('link', { name: /Cart/i }).getAttribute('href')).toBe(ROUTES.CART);
    expect(screen.getByRole('link', { name: 'Profile' }).getAttribute('href')).toBe(ROUTES.PROFILE);

    expect(screen.getByTestId('mobile-bottom-cart-badge').textContent).toBe('3');
  });

  it('hides cart badge when cartCount is 0', () => {
    render(
      <MemoryRouter initialEntries={[ROUTES.HOME]}>
        <MobileBottomNav cartCount={0} />
      </MemoryRouter>
    );

    expect(screen.queryByTestId('mobile-bottom-cart-badge')).toBeNull();
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('aria-current')).toBe('page');
  });
});

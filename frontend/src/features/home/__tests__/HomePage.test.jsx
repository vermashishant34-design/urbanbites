// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AuthProvider } from '../../auth/context/AuthContext.jsx';
import * as cartApi from '../../cart/api/cartApi.js';
import { CustomerLayout } from '../../../routes/customer/CustomerLayout.jsx';
import { HomePage } from '../../../routes/customer/HomePage.jsx';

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

function renderHome(initialUser = null) {
  return render(
    <AuthProvider initialUser={initialUser} skipInitialFetch>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<CustomerLayout />}>
            <Route index element={<HomePage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('Urban Bites HomePage', () => {
  it('renders clean word spacing across all three hero slide headlines', () => {
    renderHome();
    const heading = () => screen.getByRole('heading', { level: 1 }).textContent.replace(/\s+/g, ' ').trim();

    expect(heading()).toBe('Cravings deserve something extraordinary.');

    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(heading()).toBe('A slice of pure happiness.');
    expect(heading()).not.toContain('ofpure');

    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(heading()).toBe('Comfort in every forkful.');
  });

  it('toggles dish heart state and increments cart badge on Add click when authenticated', async () => {
    renderHome({ _id: 'u1', fullName: 'Test User', email: 'test@urbanbites.com' });

    expect(screen.getByRole('button', { name: 'Cart, 0 items' })).toBeTruthy();

    const addButtons = screen.getAllByRole('button', { name: /Add/i });
    fireEvent.click(addButtons[0]);
    fireEvent.click(addButtons[1]);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Cart, 2 items' })).toBeTruthy();
    });
    expect(cartApi.addCartItemRequest).toHaveBeenCalledTimes(2);

    const likeButtons = screen.getAllByRole('button', { name: 'Like dish' });
    fireEvent.click(likeButtons[0]);
    expect(screen.getAllByRole('button', { name: 'Unlike dish' })).toHaveLength(1);
  });

  it('validates newsletter email, shows error on invalid input, and clears input on success', () => {
    renderHome();

    const input = screen.getByLabelText('Email address');
    const submit = screen.getByRole('button', { name: /Subscribe/i });

    fireEvent.change(input, { target: { value: 'invalid-email' } });
    fireEvent.click(submit);
    expect(screen.getByRole('alert').textContent).toContain('valid email');
    expect(input.value).toBe('invalid-email');

    fireEvent.change(input, { target: { value: 'guest@urbanbites.com' } });
    fireEvent.click(submit);
    expect(screen.getByRole('status').textContent).toContain('Thank you for subscribing');
    expect(screen.getByRole('button', { name: /Subscribed/i })).toBeTruthy();
    expect(input.value).toBe('');
  });

  it('toggles mobile hamburger navigation and replaces failed images with placeholder blocks', () => {
    renderHome();

    const menuToggle = screen.getByRole('button', { name: 'Open navigation' });
    fireEvent.click(menuToggle);
    expect(screen.getByRole('navigation', { name: 'Mobile' })).toBeTruthy();

    const firstHeroImg = screen.getAllByRole('img', {
      name: /Double cheeseburger/i,
    })[0];
    fireEvent.error(firstHeroImg);
    expect(firstHeroImg.tagName).toBe('IMG');
    expect(screen.getAllByRole('img', { name: /Double cheeseburger/i })[0].tagName).toBe('DIV');
  });

  it('supports interactive category and testimonial controls', () => {
    renderHome();

    fireEvent.click(screen.getByRole('button', { name: 'Next categories' }));
    fireEvent.click(screen.getByRole('button', { name: 'Previous categories' }));

    const page2Dot = screen.getByRole('button', { name: 'Testimonial page 2' });
    fireEvent.click(page2Dot);
    expect(page2Dot.getAttribute('aria-current')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'Next testimonials' }));
    expect(screen.getByRole('button', { name: 'Testimonial page 3' }).getAttribute('aria-current')).toBe('true');
  });
});

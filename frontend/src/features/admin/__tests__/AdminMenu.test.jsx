// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ROLES, ROUTES } from '../../../constants/index.js';
import { RequireAdmin } from '../../auth/components/RequireAdmin.jsx';
import { AuthProvider } from '../../auth/context/AuthContext.jsx';
import * as adminApi from '../api/adminApi.js';
import { AdminLayout } from '../../../routes/admin/AdminLayout.jsx';
import { AdminMenuPage } from '../../../routes/admin/AdminMenuPage.jsx';

vi.mock('../../../lib/socket.js', () => ({
  createSocket: vi.fn(() => ({
    on: vi.fn(),
    off: vi.fn(),
    connect: vi.fn(),
    disconnect: vi.fn(),
  })),
}));

vi.mock('../api/adminApi.js', () => ({
  fetchAdminMenuRequest: vi.fn(),
  fetchAdminCategoriesRequest: vi.fn(),
  createFoodItemRequest: vi.fn(),
  updateFoodItemRequest: vi.fn(),
  updateFoodAvailabilityRequest: vi.fn(),
  deleteFoodItemRequest: vi.fn(),
  uploadMenuImageRequest: vi.fn(),
  createCategoryRequest: vi.fn(),
  updateCategoryRequest: vi.fn(),
  deleteCategoryRequest: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const sampleCategories = [
  { _id: 'cat-1', slug: 'burgers', name: 'Burgers', itemCount: 1 },
  { _id: 'cat-2', slug: 'pizza', name: 'Pizza', itemCount: 1 },
];

const sampleDishes = [
  {
    _id: 'food-1',
    id: 'classic-burger',
    name: 'Classic Burger',
    description: 'Double seared beef patties',
    price: 149,
    category: 'burgers',
    prepTime: '15-20 mins',
    isVeg: false,
    isAvailable: true,
    image: '/api/ide/v1/text_to_image?key=classic-burger',
  },
  {
    _id: 'food-2',
    id: 'margherita-pizza',
    name: 'Margherita Pizza',
    description: 'Fresh mozzarella and basil',
    price: 249,
    category: 'pizza',
    prepTime: '20 mins',
    isVeg: true,
    isAvailable: false,
    image: '/api/ide/v1/text_to_image?key=margherita-pizza',
  },
];

function setupMocks() {
  adminApi.fetchAdminMenuRequest.mockResolvedValue({
    overview: {
      totalItems: 2,
      availableItems: 1,
      outOfStockItems: 1,
      totalCategories: 2,
    },
    dishes: sampleDishes,
    categories: sampleCategories,
    pagination: { page: 1, totalPages: 1, total: 2 },
  });
  adminApi.fetchAdminCategoriesRequest.mockResolvedValue({
    categories: sampleCategories,
  });
}

function renderAdminMenu(user) {
  return render(
    <MemoryRouter initialEntries={[`${ROUTES.ADMIN}/menu`]}>
      <AuthProvider initialUser={user} skipInitialFetch>
        <Routes>
          <Route
            path={ROUTES.ADMIN}
            element={
              <RequireAdmin>
                <AdminLayout />
              </RequireAdmin>
            }
          >
            <Route path="menu" element={<AdminMenuPage />} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

const adminUser = {
  _id: 'admin-1',
  fullName: 'Urban Bites Admin',
  email: 'admin@urbanbites.test',
  role: ROLES.ADMIN,
};

const customerUser = {
  _id: 'cust-1',
  fullName: 'Aarav Sharma',
  email: 'aarav@urbanbites.test',
  role: ROLES.CUSTOMER,
};

describe('Admin Menu Management UI', () => {
  it('blocks Customer from accessing Admin Menu Management', () => {
    setupMocks();
    renderAdminMenu(customerUser);

    expect(screen.getByText(/Admin Access Required/i)).toBeTruthy();
    expect(adminApi.fetchAdminMenuRequest).not.toHaveBeenCalled();
  });

  it('displays overview metrics, food items, and supports search & filters', async () => {
    setupMocks();
    renderAdminMenu(adminUser);

    await waitFor(() => {
      expect(screen.getByText('Classic Burger')).toBeTruthy();
      expect(screen.getByText('Margherita Pizza')).toBeTruthy();
    });

    expect(screen.getByText('Total Food Items')).toBeTruthy();
    expect(screen.getByText('Available Items')).toBeTruthy();

    fireEvent.change(screen.getByPlaceholderText(/Search food by name/i), {
      target: { value: 'Burger' },
    });
    fireEvent.change(screen.getByLabelText(/Filter by availability/i), {
      target: { value: 'available' },
    });

    await waitFor(() => {
      expect(adminApi.fetchAdminMenuRequest).toHaveBeenLastCalledWith(
        expect.objectContaining({
          search: 'Burger',
          availability: 'available',
        })
      );
    });
  });

  it('supports Add Food Item, Edit Food Item, Availability toggle, and Delete confirmation', async () => {
    setupMocks();
    adminApi.createFoodItemRequest.mockResolvedValue({ dish: sampleDishes[0] });
    adminApi.updateFoodItemRequest.mockResolvedValue({ dish: sampleDishes[0] });
    adminApi.updateFoodAvailabilityRequest.mockResolvedValue({ dish: sampleDishes[0] });
    adminApi.deleteFoodItemRequest.mockResolvedValue({ dish: sampleDishes[0] });

    renderAdminMenu(adminUser);

    await waitFor(() => {
      expect(screen.getByText('Classic Burger')).toBeTruthy();
    });

    // Add Food Item
    fireEvent.click(screen.getByRole('button', { name: /Add Food Item/i }));
    fireEvent.change(screen.getByLabelText(/Food Name/i), {
      target: { value: 'Crispy Paneer Wrap' },
    });
    fireEvent.change(screen.getByLabelText(/Price/i), {
      target: { value: '199' },
    });
    fireEvent.change(screen.getByLabelText(/Image URL/i), {
      target: { value: '/api/ide/v1/text_to_image?key=wraps' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Create Food Item/i }));

    await waitFor(() => {
      expect(adminApi.createFoodItemRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Crispy Paneer Wrap',
          price: 199,
        })
      );
    });

    // Edit Food Item
    fireEvent.click(screen.getByRole('button', { name: /Edit Classic Burger/i }));
    fireEvent.change(screen.getByLabelText(/Price/i), {
      target: { value: '179' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));

    await waitFor(() => {
      expect(adminApi.updateFoodItemRequest).toHaveBeenCalledWith(
        'food-1',
        expect.objectContaining({ price: 179 })
      );
    });

    // Availability Toggle
    fireEvent.click(screen.getByRole('button', { name: /Toggle availability for Classic Burger/i }));
    await waitFor(() => {
      expect(adminApi.updateFoodAvailabilityRequest).toHaveBeenCalledWith('food-1', false);
    });

    // Delete Confirmation
    fireEvent.click(screen.getByRole('button', { name: /Delete Classic Burger/i }));
    expect(screen.getByText(/Remove Food Item\?/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Confirm Delete/i }));

    await waitFor(() => {
      expect(adminApi.deleteFoodItemRequest).toHaveBeenCalledWith('food-1');
    });
  });
});

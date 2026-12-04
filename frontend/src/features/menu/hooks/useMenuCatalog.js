import { useCallback, useEffect, useState } from 'react';

import { ROLES } from '../../../constants/index.js';
import { useAuth } from '../../auth/context/AuthContext.jsx';
import { createSocket } from '../../../lib/socket.js';
import { fetchPublicMenuRequest } from '../api/menuApi.js';
import { MENU_CATEGORIES, menuDishes } from '../data/menuData.js';

/**
 * Provides live menu dishes and categories from `/api/v1/menu`,
 * falling back cleanly to the static catalog when offline or in isolated tests.
 */
export function useMenuCatalog() {
  const { isAuthenticated, user } = useAuth();
  const [dishes, setDishes] = useState(menuDishes);
  const [categories, setCategories] = useState(MENU_CATEGORIES);

  const refreshMenu = useCallback(async () => {
    try {
      const data = await fetchPublicMenuRequest();
      if (Array.isArray(data?.dishes) && data.dishes.length > 0) {
        // Merge any rich static metadata (like ratings/reviews/customizations) if missing on DB doc
        const staticById = new Map(menuDishes.map((d) => [d.id, d]));
        setDishes(
          data.dishes.map((dish) => {
            const fallback = staticById.get(dish.id) || staticById.get(dish.slug);
            return fallback
              ? {
                  ...fallback,
                  ...dish,
                  rating: dish.rating ?? fallback.rating,
                  reviews: dish.reviews ?? fallback.reviews,
                  customizations:
                    dish.customizations?.length > 0
                      ? dish.customizations
                      : fallback.customizations,
                }
              : dish;
          })
        );
      } else if (Array.isArray(data?.dishes)) {
        setDishes([]);
      }

      if (Array.isArray(data?.categories) && data.categories.length > 0) {
        setCategories([
          { id: 'all', label: 'All' },
          ...data.categories.map((cat) => ({
            id: cat.slug || cat.id,
            label: cat.name,
          })),
        ]);
      }
    } catch {
      // Preserve fallback catalog if backend is unavailable in isolated tests
    }
  }, []);

  useEffect(() => {
    refreshMenu();
  }, [refreshMenu]);

  useEffect(() => {
    if (!isAuthenticated || user?.role !== ROLES.CUSTOMER) return undefined;
    const socket = createSocket({ role: ROLES.CUSTOMER });
    const handleMenuUpdate = () => {
      refreshMenu();
    };
    socket.on('menu:updated', handleMenuUpdate);
    socket.connect();

    return () => {
      socket.off('menu:updated', handleMenuUpdate);
      socket.disconnect();
    };
  }, [isAuthenticated, user?.role, refreshMenu]);

  return { dishes, categories, refreshMenu };
}

export default useMenuCatalog;

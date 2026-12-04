import { useCallback, useEffect, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';

import { MobileBottomNav } from '../../components/layout/MobileBottomNav.jsx';
import { SiteFooter } from '../../components/layout/SiteFooter.jsx';
import { SiteHeader } from '../../components/layout/SiteHeader.jsx';
import { ROLES, ROUTES } from '../../constants/index.js';
import { PwaBanners } from '../../features/pwa/PwaBanners.jsx';
import { useAuth } from '../../features/auth/context/AuthContext.jsx';
import { savePendingCartItem } from '../../features/auth/utils/pendingCart.js';
import {
  addCartItemRequest,
  fetchCartRequest,
  removeCartItemRequest,
  updateCartItemQuantityRequest,
} from '../../features/cart/api/cartApi.js';

/**
 * Shared chrome for every customer-facing page.
 * `id="top"` anchors the "Home" navigation links to the very top of the page.
 *
 * Syncs cart state with the backend `/api/v1/cart` endpoints when authenticated,
 * and redirects unauthenticated users to `/signup` whenever they click Add to Cart
 * on any product.
 */
export function CustomerLayout() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [cartItems, setCartItems] = useState([]);
  const isAdmin = isAuthenticated && user?.role === ROLES.ADMIN;
  const isRider = isAuthenticated && user?.role === ROLES.RIDER;
  const isCustomer = isAuthenticated && (user?.role === ROLES.CUSTOMER || !user?.role);

  useEffect(() => {
    if (!isCustomer) {
      setCartItems([]);
      return undefined;
    }

    let active = true;
    fetchCartRequest()
      .then((data) => {
        if (active) {
          setCartItems(data?.items ?? []);
        }
      })
      .catch(() => {
        if (active) setCartItems([]);
      });

    return () => {
      active = false;
    };
  }, [isCustomer, user?._id]);

  const addToCart = useCallback(
    async (dish, quantity = 1, customizations = null, options = {}) => {
      if (isAdmin) {
        navigate(ROUTES.ADMIN);
        return null;
      }
      if (isRider) {
        navigate(ROUTES.RIDER);
        return null;
      }

      const qty = Math.max(1, Number(quantity) || 1);

      if (!isAuthenticated && !options.forceAuthenticated) {
        if (dish?.id) {
          savePendingCartItem({
            dishId: dish.id,
            dishName: dish.name || '',
            quantity: qty,
            customizations,
          });
        }
        navigate(ROUTES.SIGNUP, {
          state: {
            fromCart: true,
            message: 'Create an account or log in to add items to your cart.',
          },
        });
        return null;
      }

      if ((isCustomer || options.forceAuthenticated) && dish?.id) {
        const data = await addCartItemRequest({
          dishId: dish.id,
          quantity: qty,
          customizations,
        });
        setCartItems(data?.items ?? []);
        return data;
      }

      return null;
    },
    [isAdmin, isRider, isAuthenticated, isCustomer, navigate]
  );

  const updateCartItemQuantity = useCallback(
    async (cartKey, quantity) => {
      const nextQty = Math.max(1, Math.floor(Number(quantity) || 1));
      if (!isCustomer || !cartKey) return null;

      const data = await updateCartItemQuantityRequest({ cartKey, quantity: nextQty });
      setCartItems(data?.items ?? []);
      return data;
    },
    [isCustomer]
  );

  const removeCartItem = useCallback(
    async (cartKey) => {
      if (!isCustomer || !cartKey) return null;

      const data = await removeCartItemRequest(cartKey);
      setCartItems(data?.items ?? []);
      return data;
    },
    [isCustomer]
  );

  const refreshCart = useCallback(async () => {
    if (!isCustomer) {
      setCartItems([]);
      return null;
    }
    const data = await fetchCartRequest();
    setCartItems(data?.items ?? []);
    return data;
  }, [isCustomer]);

  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);
  const cartSubtotal = cartItems.reduce(
    (sum, item) => sum + (item.unitPrice ?? item.price ?? 0) * item.quantity,
    0
  );

  return (
    <div
      id="top"
      className="flex min-h-screen flex-col bg-cream pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0"
    >
      <SiteHeader cartCount={cartCount} />
      <PwaBanners />
      <main className="w-full min-w-0 flex-1">
        <Outlet
          context={{
            addToCart,
            updateCartItemQuantity,
            removeCartItem,
            refreshCart,
            cartItems,
            cartCount,
            cartSubtotal,
          }}
        />
      </main>
      <SiteFooter />
      <MobileBottomNav cartCount={cartCount} />
    </div>
  );
}

export default CustomerLayout;

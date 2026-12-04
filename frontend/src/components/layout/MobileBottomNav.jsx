import { Home, Package, ShoppingCart, User, UtensilsCrossed } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

import { ROUTES } from '../../constants/index.js';
import { cx } from '../../lib/cx.js';

const BOTTOM_NAV_ITEMS = [
  { label: 'Home', to: ROUTES.HOME, icon: Home, match: (p) => p === ROUTES.HOME },
  {
    label: 'Menu',
    to: ROUTES.MENU,
    icon: UtensilsCrossed,
    match: (p) => p === ROUTES.MENU || p.startsWith('/food/'),
  },
  {
    label: 'Orders',
    to: ROUTES.ORDERS,
    icon: Package,
    match: (p) => p === ROUTES.ORDERS || p.startsWith(`${ROUTES.ORDERS}/`),
  },
  {
    label: 'Cart',
    to: ROUTES.CART,
    icon: ShoppingCart,
    match: (p) => p === ROUTES.CART || p === ROUTES.CHECKOUT,
    showBadge: true,
  },
  {
    label: 'Profile',
    to: ROUTES.PROFILE,
    icon: User,
    match: (p) => p === ROUTES.PROFILE,
  },
];

/**
 * Fixed mobile bottom navigation (< 768px).
 * Respects safe-area insets on modern Android/iOS devices and displays
 * the live cart badge without duplicating cart or auth state.
 */
export function MobileBottomNav({ cartCount = 0 }) {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-black/[0.08] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-md md:hidden"
    >
      <ul className="grid grid-cols-5 items-stretch">
        {BOTTOM_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.match(pathname);

          return (
            <li key={item.to}>
              <Link
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium transition-colors',
                  active ? 'font-semibold text-brand' : 'text-ink-muted hover:text-brand'
                )}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 h-0.5 w-8 rounded-full bg-brand"
                  />
                ) : null}
                <span className="relative flex h-6 w-6 items-center justify-center">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {item.showBadge && cartCount > 0 ? (
                    <span
                      data-testid="mobile-bottom-cart-badge"
                      className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold leading-none text-ink"
                    >
                      {cartCount}
                    </span>
                  ) : null}
                </span>
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default MobileBottomNav;

import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Search, ShoppingCart, User, X } from 'lucide-react';

import { ROLES, ROUTES } from '../../constants/index.js';
import { useAuth } from '../../features/auth/context/AuthContext.jsx';
import { Container } from '../ui/Container.jsx';
import { cx } from '../../lib/cx.js';

const NAV_LINKS = [
  { label: 'Home', to: ROUTES.HOME, hash: '#top' },
  { label: 'Menu', to: ROUTES.MENU },
  { label: 'About', to: `${ROUTES.HOME}#why-choose`, hash: '#why-choose' },
  { label: 'Contact', to: `${ROUTES.HOME}#footer`, hash: '#footer' },
];

/**
 * Sticky top navigation. Cream background, centered pill search, user avatar
 * and a cart button whose badge count is driven by the parent layout.
 */
export function SiteHeader({ cartCount = 0 }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, isAuthenticated, logout } = useAuth();
  const isAdmin = isAuthenticated && user?.role === ROLES.ADMIN;
  const isRider = isAuthenticated && user?.role === ROLES.RIDER;
  const isHome = pathname === ROUTES.HOME;

  useEffect(() => {
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!accountOpen) return undefined;
    const handleOutsideClick = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [accountOpen]);

  const handleLogout = async () => {
    setAccountOpen(false);
    setMenuOpen(false);
    await logout();
  };

  const isLinkActive = (link) => {
    if (link.label === 'Home') return isHome;
    if (link.label === 'Menu') return pathname === ROUTES.MENU;
    return false;
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-black/[0.06] bg-cream">
      <Container className="flex h-12 items-center justify-between gap-4 md:h-[68px] md:gap-6 lg:gap-8">
        {/* Left: Logo + Desktop nav */}
        <div className="flex shrink-0 items-center gap-6 lg:gap-9 xl:gap-12">
          <Link to={ROUTES.HOME} className="flex shrink-0 items-center gap-2" aria-label="Urban Bites home">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-cream">
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
                <path
                  d="M12 2c-1.2 2.4-2 4.8-2 7a4 4 0 0 0 8 0c0-2.2-.8-4.6-2-7"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M6 21c1.5-3 3.5-5 6-5s4.5 2 6 5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="font-display text-xl font-bold text-brand">Urban Bites</span>
          </Link>

          <nav className="hidden items-center gap-6 xl:gap-8 lg:flex" aria-label="Primary">
            {NAV_LINKS.map((link) => {
              const active = isLinkActive(link);
              const classes = cx(
                'relative pb-1 text-sm font-medium transition-colors 2xl:text-[15px]',
                active ? 'text-brand' : 'text-ink/70 hover:text-brand'
              );
              const indicator = active ? (
                <span className="absolute -bottom-0.5 left-0 h-0.5 w-full rounded-full bg-brand" />
              ) : null;

              if (isHome && link.hash) {
                return (
                  <a key={link.label} href={link.hash} className={classes}>
                    {link.label}
                    {indicator}
                  </a>
                );
              }

              return (
                <Link key={link.label} to={link.to} className={classes}>
                  {link.label}
                  {indicator}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Search (desktop/tablet, centered in remaining space) */}
        <div className="hidden min-w-0 flex-1 max-w-[520px] md:block">
          <label className="relative block">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              placeholder="Search for food..."
              className="w-full rounded-full border border-black/10 bg-white py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 2xl:text-[15px]"
            />
          </label>
        </div>

        {/* Right actions */}
        <div className="flex shrink-0 items-center gap-2">
          <div ref={accountRef} className="relative">
            <button
              type="button"
              onClick={() => setAccountOpen((open) => !open)}
              aria-expanded={accountOpen}
              aria-haspopup="menu"
              aria-label="Your account"
              className="hidden h-11 w-11 items-center justify-center rounded-full bg-brand text-cream transition-transform hover:scale-105 active:scale-95 sm:flex"
            >
              <User className="h-4 w-4" />
            </button>

            {accountOpen ? (
              <div
                role="menu"
                aria-label="Account options"
                className="absolute right-0 mt-2 w-56 rounded-2xl border border-black/10 bg-white p-2 shadow-xl"
              >
                {isAdmin ? (
                  <>
                    <div className="border-b border-black/[0.06] px-3 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-brand">
                        Admin Session
                      </p>
                      <p className="truncate text-sm font-semibold text-ink">{user?.fullName}</p>
                      <p className="truncate text-xs text-ink-muted">{user?.email}</p>
                    </div>
                    <Link
                      to={ROUTES.ADMIN}
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="mt-1 block rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-cream hover:text-brand"
                    >
                      Go to Admin Panel
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-red-700 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Logout
                    </button>
                  </>
                ) : isRider ? (
                  <>
                    <div className="border-b border-black/[0.06] px-3 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-brand">
                        Rider Session
                      </p>
                      <p className="truncate text-sm font-semibold text-ink">{user?.fullName}</p>
                      <p className="truncate text-xs text-ink-muted">{user?.email}</p>
                    </div>
                    <Link
                      to={ROUTES.RIDER}
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="mt-1 block rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-cream hover:text-brand"
                    >
                      Go to Rider Dashboard
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-red-700 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Logout
                    </button>
                  </>
                ) : isAuthenticated ? (
                  <>
                    <div className="border-b border-black/[0.06] px-3 py-2">
                      <p className="truncate text-sm font-semibold text-ink">{user?.fullName}</p>
                      <p className="truncate text-xs text-ink-muted">{user?.email}</p>
                    </div>
                    <Link
                      to={ROUTES.PROFILE}
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="mt-1 block rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-cream hover:text-brand"
                    >
                      My Profile
                    </Link>
                    <Link
                      to={ROUTES.ORDERS}
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-cream hover:text-brand"
                    >
                      My Orders
                    </Link>
                    <Link
                      to={ROUTES.CART}
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-cream hover:text-brand"
                    >
                      My Cart ({cartCount})
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-red-700 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to={ROUTES.LOGIN}
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-cream hover:text-brand"
                    >
                      Login
                    </Link>
                    <Link
                      to={ROUTES.SIGNUP}
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-xl px-3 py-2 text-sm font-semibold text-brand hover:bg-cream"
                    >
                      Create Account
                    </Link>
                  </>
                )}
              </div>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => navigate(ROUTES.CART)}
            aria-label={`Cart, ${cartCount} items`}
            className="relative flex h-11 w-11 items-center justify-center rounded-full text-ink transition-transform hover:scale-105 active:scale-95"
          >
            <ShoppingCart className="h-5 w-5" />
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-ink">
              {cartCount}
            </span>
          </button>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink lg:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </Container>

      <Container className="pb-3 md:hidden">
        <label className="relative block">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            placeholder="Search for food..."
            className="w-full rounded-full border border-black/10 bg-white py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
        </label>
      </Container>

      {/* Mobile search + nav panel */}
      {menuOpen ? (
        <div
          id="mobile-navigation"
          className="max-h-[calc(100svh-4rem)] overflow-y-auto border-t border-black/[0.06] bg-cream lg:hidden"
        >
          <Container className="py-4">
            <nav className="mt-3 flex flex-col" aria-label="Mobile">
              {NAV_LINKS.map((link) => {
                const active = isLinkActive(link);
                const classes = cx(
                  'rounded-xl px-3 py-2.5 text-sm font-medium',
                  active ? 'bg-brand/10 text-brand' : 'text-ink/75 hover:bg-black/5'
                );

                if (isHome && link.hash) {
                  return (
                    <a
                      key={link.label}
                      href={link.hash}
                      onClick={() => setMenuOpen(false)}
                      className={classes}
                    >
                      {link.label}
                    </a>
                  );
                }

                return (
                  <Link
                    key={link.label}
                    to={link.to}
                    onClick={() => setMenuOpen(false)}
                    className={classes}
                  >
                    {link.label}
                  </Link>
                );
              })}

              <div className="mt-2 border-t border-black/[0.06] pt-2">
                {isAdmin ? (
                  <>
                    <p className="px-3 py-1.5 text-xs font-semibold text-brand">
                      Admin Session · {user?.fullName}
                    </p>
                    <Link
                      to={ROUTES.ADMIN}
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-xl px-3 py-2.5 text-sm font-medium text-ink/75 hover:bg-black/5"
                    >
                      Go to Admin Panel
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-700 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Logout
                    </button>
                  </>
                ) : isRider ? (
                  <>
                    <p className="px-3 py-1.5 text-xs font-semibold text-brand">
                      Rider Session · {user?.fullName}
                    </p>
                    <Link
                      to={ROUTES.RIDER}
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-xl px-3 py-2.5 text-sm font-medium text-ink/75 hover:bg-black/5"
                    >
                      Go to Rider Dashboard
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-700 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Logout
                    </button>
                  </>
                ) : isAuthenticated ? (
                  <>
                    <p className="px-3 py-1.5 text-xs font-semibold text-ink-muted">
                      Signed in as {user?.fullName}
                    </p>
                    <Link
                      to={ROUTES.ORDERS}
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-xl px-3 py-2.5 text-sm font-medium text-ink/75 hover:bg-black/5"
                    >
                      My Orders
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-700 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to={ROUTES.LOGIN}
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-xl px-3 py-2.5 text-sm font-medium text-ink/75 hover:bg-black/5"
                    >
                      Login
                    </Link>
                    <Link
                      to={ROUTES.SIGNUP}
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-brand hover:bg-brand/10"
                    >
                      Create Account
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </Container>
        </div>
      ) : null}
    </header>
  );
}

export default SiteHeader;

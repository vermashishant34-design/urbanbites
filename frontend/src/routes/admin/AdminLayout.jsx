import { useEffect, useState } from 'react';
import {
  Bell,
  Bike,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';

import { ROLES, ROUTES } from '../../constants/index.js';
import { useAuth } from '../../features/auth/context/AuthContext.jsx';
import { cx } from '../../lib/cx.js';
import { createSocket } from '../../lib/socket.js';

const ADMIN_NAV = [
  { label: 'Dashboard', to: ROUTES.ADMIN, icon: LayoutDashboard, end: true },
  { label: 'Order Management', to: `${ROUTES.ADMIN}/orders`, icon: ClipboardList },
  { label: 'Menu Management', to: `${ROUTES.ADMIN}/menu`, icon: UtensilsCrossed },
  { label: 'Rider Management', to: `${ROUTES.ADMIN}/riders`, icon: Bike },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [liveEventTick, setLiveEventTick] = useState(0);
  const [latestOrderNotice, setLatestOrderNotice] = useState('');
  const [latestOrderEvent, setLatestOrderEvent] = useState(null);

  useEffect(() => {
    const socket = createSocket({ role: ROLES.ADMIN });

    const handleNewOrder = (payload) => {
      if (!payload?.order) return;
      setLatestOrderEvent({ type: 'new', order: payload.order });
      setLatestOrderNotice(`New order received: ${payload.order.orderNumber}`);
      setLiveEventTick((t) => t + 1);
    };

    const handleOrderUpdated = (payload) => {
      if (!payload?.order) return;
      setLatestOrderEvent({ type: 'updated', order: payload.order });
      setLiveEventTick((t) => t + 1);
    };

    socket.on('admin:new_order', handleNewOrder);
    socket.on('admin:order_updated', handleOrderUpdated);
    socket.connect();

    return () => {
      socket.off('admin:new_order', handleNewOrder);
      socket.off('admin:order_updated', handleOrderUpdated);
      socket.disconnect();
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-cream text-ink">
      {/* Sidebar (desktop) */}
      <aside className="hidden w-64 shrink-0 flex-col bg-forest text-cream lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-6">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold text-ink">
            <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-lg font-bold leading-none">Urban Bites</p>
            <p className="mt-0.5 text-[11px] text-cream/70">Admin Portal</p>
          </div>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 space-y-1 p-4">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cx(
                    'flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors',
                    isActive
                      ? 'bg-gold text-ink'
                      : 'text-cream/80 hover:bg-white/10 hover:text-cream'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <Link
            to={ROUTES.HOME}
            className="flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium text-cream/80 hover:bg-white/10 hover:text-cream"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            View Customer Store
          </Link>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-64 flex-col bg-forest text-cream">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
              <span className="font-display text-lg font-bold">Urban Bites Admin</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close admin menu"
                className="rounded-full p-1.5 text-cream/80 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-4">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      cx(
                        'flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold',
                        isActive ? 'bg-gold text-ink' : 'text-cream/80 hover:bg-white/10'
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-black/[0.06] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="rounded-lg p-2 text-ink hover:bg-cream lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-display text-lg font-bold text-brand lg:hidden">
              Urban Bites Admin
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {latestOrderNotice ? (
              <Link
                to={`${ROUTES.ADMIN}/orders`}
                onClick={() => setLatestOrderNotice('')}
                className="inline-flex items-center gap-1.5 rounded-full bg-gold/20 px-3 py-1 text-xs font-semibold text-ink"
              >
                <Bell className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                {latestOrderNotice}
              </Link>
            ) : null}

            <span className="hidden text-xs font-medium text-ink-muted sm:inline">
              {user?.fullName}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-cream"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Logout
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet context={{ liveEventTick, latestOrderEvent }} />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;

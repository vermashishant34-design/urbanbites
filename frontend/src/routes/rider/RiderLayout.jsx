import { useEffect, useState } from 'react';
import {
  Bell,
  Bike,
  ClipboardList,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';

import { ROLES, ROUTES } from '../../constants/index.js';
import { useAuth } from '../../features/auth/context/AuthContext.jsx';
import { cx } from '../../lib/cx.js';
import { createSocket } from '../../lib/socket.js';

const RIDER_NAV = [
  { label: 'Dashboard', to: ROUTES.RIDER, icon: LayoutDashboard, end: true },
  { label: 'Assigned Orders', to: `${ROUTES.RIDER}/orders`, icon: ClipboardList },
  { label: 'Delivery History', to: `${ROUTES.RIDER}/history`, icon: History },
];

export function RiderLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [liveEventTick, setLiveEventTick] = useState(0);
  const [latestNotice, setLatestNotice] = useState('');

  useEffect(() => {
    const socket = createSocket({ role: ROLES.RIDER });

    const handleAssigned = (payload) => {
      if (!payload?.order) return;
      setLatestNotice(`New delivery assigned: ${payload.order.orderNumber}`);
      setLiveEventTick((t) => t + 1);
    };

    const handleUpdated = (payload) => {
      if (!payload?.order) return;
      setLiveEventTick((t) => t + 1);
    };

    socket.on('rider:order_assigned', handleAssigned);
    socket.on('rider:order_updated', handleUpdated);
    socket.connect();

    return () => {
      socket.off('rider:order_assigned', handleAssigned);
      socket.off('rider:order_updated', handleUpdated);
      socket.disconnect();
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-cream text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-forest text-cream lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-6">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold text-ink">
            <Bike className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-lg font-bold leading-none">Urban Bites</p>
            <p className="mt-0.5 text-[11px] text-cream/70">Rider Portal</p>
          </div>
        </div>

        <nav aria-label="Rider navigation" className="flex-1 space-y-1 p-4">
          {RIDER_NAV.map((item) => {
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
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-red-300 transition-colors hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-64 flex-col bg-forest text-cream">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
              <span className="font-display text-lg font-bold">Urban Bites Rider</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close rider menu"
                className="rounded-lg p-1 text-cream/80 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-4">
              {RIDER_NAV.map((item) => {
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
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
            <div className="border-t border-white/10 p-4">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-red-300 hover:bg-white/10"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Logout
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-black/[0.06] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open rider menu"
              className="rounded-lg p-2 text-ink hover:bg-cream lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-ink-muted">
              Delivery Staff · {user?.fullName || 'Rider'}
            </span>
          </div>

          {latestNotice ? (
            <div
              role="status"
              className="hidden items-center gap-2 rounded-full bg-brand/10 px-3.5 py-1 text-xs font-semibold text-brand sm:inline-flex"
            >
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              {latestNotice}
            </div>
          ) : null}
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet context={{ liveEventTick }} />
        </main>
      </div>
    </div>
  );
}

export default RiderLayout;

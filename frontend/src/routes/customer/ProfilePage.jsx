import { useEffect, useState } from 'react';
import {
  Bike,
  Eye,
  Navigation,
  Package,
  Phone,
  ShoppingBag,
  User as UserIcon,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

import { Button } from '../../components/ui/Button.jsx';
import { Container } from '../../components/ui/Container.jsx';
import { SafeImage } from '../../components/ui/SafeImage.jsx';
import { ROUTES } from '../../constants/index.js';
import { useAuth } from '../../features/auth/context/AuthContext.jsx';
import { fetchMyOrdersRequest } from '../../features/checkout/api/checkoutApi.js';
import {
  formatOrderDate,
  getOrderStatusLabel,
  isOrderActive,
} from '../../features/orders/utils/orderStatus.js';
import { cx } from '../../lib/cx.js';

/**
 * Customer Profile page with integrated "My Orders" order history section.
 */
export function ProfilePage({ defaultSection = 'profile' }) {
  const location = useLocation();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const initialSection =
    location.pathname === ROUTES.ORDERS || location.search.includes('tab=orders')
      ? 'orders'
      : defaultSection;

  const [activeSection, setActiveSection] = useState(initialSection);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState('');

  useEffect(() => {
    if (location.pathname === ROUTES.ORDERS || location.search.includes('tab=orders')) {
      setActiveSection('orders');
    }
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!isAuthenticated) {
      setOrders([]);
      setOrdersLoading(false);
      return undefined;
    }

    let active = true;
    setOrdersLoading(true);
    setOrdersError('');

    fetchMyOrdersRequest()
      .then((data) => {
        if (active) setOrders(data?.orders ?? []);
      })
      .catch(() => {
        if (active) setOrdersError('Unable to load your order history right now.');
      })
      .finally(() => {
        if (active) setOrdersLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated, user?._id]);

  if (authLoading) {
    return (
      <section className="bg-cream py-12">
        <Container>
          <p className="text-center text-sm text-ink-muted">Loading profile...</p>
        </Container>
      </section>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className="page-leaf-edge bg-cream py-12 sm:py-16">
        <Container>
          <div className="card-surface mx-auto max-w-md rounded-2xl bg-white p-6 text-center sm:p-8">
            <h1 className="font-display text-2xl font-bold text-ink">Customer Account</h1>
            <p className="mt-2 text-sm text-ink-muted">
              Please log in to view your profile and order history.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button as={Link} to={ROUTES.LOGIN} variant="primary" size="md">
                Login
              </Button>
              <Button as={Link} to={ROUTES.SIGNUP} variant="outline-gold" size="md">
                Create Account
              </Button>
            </div>
          </div>
        </Container>
      </section>
    );
  }

  return (
    <section className="page-leaf-edge bg-cream py-8 sm:py-12">
      <Container>
        <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">My Account</h1>

        <div className="mt-6 grid gap-6 lg:grid-cols-[240px_1fr] lg:gap-8">
          {/* Profile Sidebar Navigation */}
          <nav
            aria-label="Account sections"
            className="card-surface flex h-fit w-full min-w-0 flex-wrap gap-2 rounded-2xl bg-white p-2 lg:flex-col"
          >
            <button
              type="button"
              onClick={() => setActiveSection('profile')}
              aria-current={activeSection === 'profile' ? 'page' : undefined}
              className={cx(
                'flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-colors sm:justify-start sm:px-4 sm:text-sm lg:flex-none',
                activeSection === 'profile'
                  ? 'bg-brand text-cream'
                  : 'text-ink/80 hover:bg-cream hover:text-brand'
              )}
            >
              <UserIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Account Details</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('orders')}
              aria-current={activeSection === 'orders' ? 'page' : undefined}
              className={cx(
                'flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-colors sm:justify-start sm:px-4 sm:text-sm lg:flex-none',
                activeSection === 'orders'
                  ? 'bg-brand text-cream'
                  : 'text-ink/80 hover:bg-cream hover:text-brand'
              )}
            >
              <Package className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">My Orders</span>
            </button>
          </nav>

          {/* Main Section Content */}
          <div className="min-w-0 w-full">
            {activeSection === 'profile' ? (
              <div className="card-surface min-w-0 rounded-2xl bg-white p-5 sm:p-8">
                <h2 className="font-display text-2xl font-bold text-ink">Account Details</h2>
                <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                  <div className="min-w-0 rounded-xl bg-card p-4 ring-1 ring-black/[0.06]">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-brand">
                      Full Name
                    </dt>
                    <dd className="mt-1 break-words font-medium text-ink">{user?.fullName}</dd>
                  </div>
                  <div className="min-w-0 rounded-xl bg-card p-4 ring-1 ring-black/[0.06]">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-brand">
                      Email Address
                    </dt>
                    <dd className="mt-1 break-all font-medium text-ink">{user?.email}</dd>
                  </div>
                  {user?.phone ? (
                    <div className="min-w-0 rounded-xl bg-card p-4 ring-1 ring-black/[0.06]">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-brand">
                        Phone Number
                      </dt>
                      <dd className="mt-1 break-words font-medium text-ink">{user.phone}</dd>
                    </div>
                  ) : null}
                </dl>
                <div className="mt-6">
                  <Button
                    type="button"
                    onClick={() => setActiveSection('orders')}
                    variant="primary"
                    size="md"
                  >
                    View My Orders
                  </Button>
                </div>
              </div>
            ) : (
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-2xl font-bold text-ink">My Orders</h2>
                  {orders.length > 0 ? (
                    <span className="text-xs font-medium text-ink-muted sm:text-sm">
                      {orders.length} {orders.length === 1 ? 'order' : 'orders'}
                    </span>
                  ) : null}
                </div>

                {ordersLoading ? (
                  <div className="card-surface rounded-2xl bg-white p-8 text-center text-sm text-ink-muted">
                    Loading your orders...
                  </div>
                ) : ordersError ? (
                  <div
                    role="alert"
                    className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm font-medium text-red-800"
                  >
                    {ordersError}
                  </div>
                ) : orders.length === 0 ? (
                  <div className="card-surface rounded-2xl bg-white p-8 text-center sm:p-10">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand/10 text-brand">
                      <ShoppingBag className="h-7 w-7" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 font-display text-2xl font-bold text-ink">
                      No orders yet
                    </h3>
                    <p className="mt-2 text-sm text-ink-muted">
                      Explore our freshly prepared burgers, pizzas, and more to place your first
                      order.
                    </p>
                    <Button as={Link} to={ROUTES.MENU} variant="primary" size="md" className="mt-6">
                      Start Ordering
                    </Button>
                  </div>
                ) : (
                  <ul className="space-y-4">
                    {orders.map((order) => {
                      const items = order.items ?? [];
                      const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
                      const activeOrder = isOrderActive(order.status);
                      const statusLabel = getOrderStatusLabel(order.status);

                      return (
                        <li
                          key={order._id}
                          className="card-surface w-full min-w-0 rounded-2xl bg-white p-4 sm:p-6"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-black/[0.06] pb-4">
                            <div className="min-w-0">
                              <p className="break-all text-sm font-bold text-ink sm:text-base">
                                {order.orderNumber}
                              </p>
                              {order.createdAt ? (
                                <p className="mt-0.5 text-xs text-ink-muted">
                                  {formatOrderDate(order.createdAt)}
                                </p>
                              ) : null}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={cx(
                                  'rounded-full px-3 py-1 text-xs font-semibold',
                                  order.status === 'cancelled'
                                    ? 'bg-red-50 text-red-700 ring-1 ring-red-200'
                                    : order.status === 'delivered'
                                      ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                                      : 'bg-gold/20 text-ink'
                                )}
                              >
                                {statusLabel}
                              </span>
                            </div>
                          </div>

                          {/* Product thumbnails & names */}
                          <div className="mt-4 flex flex-wrap items-start gap-3">
                            <div className="flex shrink-0 -space-x-2">
                              {items.slice(0, 3).map((item, idx) => (
                                <div
                                  key={`${item.cartKey ?? item.dishId}-${idx}`}
                                  className="h-12 w-12 overflow-hidden rounded-xl border-2 border-white shadow-sm"
                                >
                                  <SafeImage
                                    src={item.image}
                                    alt={item.name}
                                    className="h-full w-full object-cover"
                                  />
                                </div>
                              ))}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="break-words text-sm font-medium leading-snug text-ink">
                                {items.map((i) => `${i.name} × ${i.quantity}`).join(', ')}
                              </p>
                              <p className="mt-0.5 text-xs text-ink-muted">
                                {itemCount} {itemCount === 1 ? 'item' : 'items'} •{' '}
                                <span className="uppercase">{order.paymentMethod}</span> (
                                <span className="capitalize">{order.paymentStatus}</span>)
                              </p>
                              {order.assignedRider?.fullName ? (
                                <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm font-semibold text-brand">
                                  <span className="inline-flex items-center gap-1.5">
                                    <Bike className="h-4 w-4" aria-hidden="true" />
                                    Delivery Partner: {order.assignedRider.fullName}
                                  </span>
                                  {order.assignedRider.phone ? (
                                    <span className="inline-flex items-center gap-1 text-ink">
                                      <Phone className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                                      {order.assignedRider.phone}
                                    </span>
                                  ) : null}
                                </p>
                              ) : null}
                            </div>
                            <p className="shrink-0 text-base font-bold text-brand sm:text-lg">
                              ₹{order.pricing?.total ?? 0}
                            </p>
                          </div>

                          <div className="mt-4 flex flex-wrap items-center justify-end gap-3 border-t border-black/[0.06] pt-4">
                            <Link
                              to={`${ROUTES.ORDERS}/${order._id}`}
                              state={{ order, fromHistory: true }}
                              className="inline-flex items-center gap-1.5 rounded-full border border-brand px-4 py-1.5 text-xs font-semibold text-brand transition-colors hover:bg-brand hover:text-cream sm:text-sm"
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              View Details
                            </Link>

                            {activeOrder ? (
                              <Link
                                to={`${ROUTES.ORDERS}/${order._id}/track`}
                                state={{ order }}
                                className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-gold-hover sm:text-sm"
                              >
                                <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                                Track Order
                              </Link>
                            ) : (
                              <span className="text-xs font-semibold text-ink-muted">
                                {statusLabel}
                              </span>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}

export default ProfilePage;

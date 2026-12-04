import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Bike, CheckCircle2, ClipboardList, Truck } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';

import { ROUTES } from '../../constants/index.js';
import { fetchRiderDashboardRequest } from '../../features/rider/api/riderApi.js';
import { formatOrderDate } from '../../features/orders/utils/orderStatus.js';

export function RiderDashboardPage() {
  const { liveEventTick = 0 } = useOutletContext() || {};
  const [stats, setStats] = useState(null);
  const [activeOrders, setActiveOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      const data = await fetchRiderDashboardRequest();
      setStats(data.stats);
      setActiveOrders(data.activeOrders ?? []);
      setError('');
    } catch {
      setError('Unable to load rider dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, liveEventTick]);

  if (loading) {
    return <p className="text-sm text-ink-muted">Loading rider dashboard...</p>;
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800"
      >
        {error}
      </div>
    );
  }

  const cards = [
    { label: 'Total Assigned Orders', value: stats?.totalAssigned ?? 0, icon: ClipboardList },
    { label: 'Active Deliveries', value: stats?.activeDeliveries ?? 0, icon: Truck },
    { label: 'Completed Deliveries', value: stats?.completedDeliveries ?? 0, icon: CheckCircle2 },
    { label: "Today's Delivery Count", value: stats?.todaysDeliveries ?? 0, icon: Bike },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">Rider Dashboard</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Live delivery assignments and performance summary.
          </p>
        </div>

        <Link
          to={`${ROUTES.RIDER}/orders`}
          className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-cream shadow-md shadow-brand/20 transition-colors hover:bg-brand/90"
        >
          View Assigned Orders
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card-surface rounded-2xl bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  {card.label}
                </p>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand/10 text-brand">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-ink">{card.value}</p>
            </div>
          );
        })}
      </div>

      <div className="card-surface rounded-2xl bg-white p-6">
        <div className="flex items-center justify-between border-b border-black/[0.06] pb-4">
          <h2 className="font-display text-xl font-bold text-ink">Active Deliveries</h2>
          <Link
            to={`${ROUTES.RIDER}/orders`}
            className="text-xs font-semibold text-brand hover:underline"
          >
            Open Delivery Queue
          </Link>
        </div>

        {activeOrders.length === 0 ? (
          <p className="mt-4 text-sm text-ink-muted">
            No active deliveries assigned right now.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-black/[0.06]">
            {activeOrders.map((order) => (
              <div
                key={order._id}
                className="flex flex-wrap items-center justify-between gap-4 py-3.5 text-sm"
              >
                <div>
                  <p className="font-semibold text-ink">{order.orderNumber}</p>
                  <p className="text-xs text-ink-muted">
                    {order.shippingAddress?.fullName} · {order.shippingAddress?.street},{' '}
                    {order.shippingAddress?.city}
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-block rounded-full bg-brand/10 px-3 py-0.5 text-xs font-semibold capitalize text-brand">
                    {(order.deliveryStatus || 'assigned').replace(/_/g, ' ')}
                  </span>
                  <p className="mt-1 text-xs text-ink-muted">
                    Assigned {formatOrderDate(order.assignedAt || order.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default RiderDashboardPage;

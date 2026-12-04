import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChefHat,
  Clock,
  IndianRupee,
  Package,
  Truck,
} from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';

import { ROUTES } from '../../constants/index.js';
import { fetchAdminDashboardRequest } from '../../features/admin/api/adminApi.js';
import {
  formatOrderDate,
  getOrderStatusLabel,
} from '../../features/orders/utils/orderStatus.js';

export function AdminDashboardPage() {
  const { liveEventTick = 0 } = useOutletContext() || {};
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      const data = await fetchAdminDashboardRequest();
      setStats(data.stats);
      setRecentOrders(data.recentOrders ?? []);
      setError('');
    } catch {
      setError('Unable to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, liveEventTick]);

  if (loading) {
    return <p className="text-sm text-ink-muted">Loading dashboard...</p>;
  }

  if (error) {
    return (
      <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {error}
      </div>
    );
  }

  const cards = [
    { label: 'Total Orders', value: stats?.totalOrders ?? 0, icon: Package },
    { label: 'New / Pending Orders', value: stats?.pendingOrders ?? 0, icon: Clock },
    { label: 'Preparing Orders', value: stats?.preparingOrders ?? 0, icon: ChefHat },
    { label: 'Out for Delivery', value: stats?.outForDeliveryOrders ?? 0, icon: Truck },
    { label: 'Delivered Orders', value: stats?.deliveredOrders ?? 0, icon: CheckCircle2 },
    {
      label: 'Total Revenue',
      value: `₹${stats?.totalRevenue ?? 0}`,
      icon: IndianRupee,
    },
    {
      label: "Today's Revenue",
      value: `₹${stats?.todaysRevenue ?? 0}`,
      icon: IndianRupee,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">Restaurant Dashboard</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Live order metrics and revenue from Urban Bites orders.
          </p>
        </div>

        <Link
          to={`${ROUTES.ADMIN}/orders`}
          className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-cream shadow-md shadow-brand/20 transition-colors hover:bg-brand/90"
        >
          Manage Orders
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="card-surface rounded-2xl bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  {card.label}
                </p>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand/10 text-brand">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 font-display text-2xl font-bold text-ink">{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Recent Orders */}
      <div className="card-surface rounded-2xl bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-ink">Recent Orders</h2>
          <Link
            to={`${ROUTES.ADMIN}/orders`}
            className="text-sm font-semibold text-brand hover:underline"
          >
            View all
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <p className="mt-4 text-sm text-ink-muted">No orders placed yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-black/[0.06] text-xs uppercase text-ink-muted">
                  <th className="py-2.5 pr-4">Order ID</th>
                  <th className="py-2.5 pr-4">Customer</th>
                  <th className="py-2.5 pr-4">Placed</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Total</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td className="py-3 pr-4 font-semibold text-ink">{order.orderNumber}</td>
                    <td className="py-3 pr-4 text-ink-muted">
                      {order.user?.fullName || order.shippingAddress?.fullName}
                    </td>
                    <td className="py-3 pr-4 text-xs text-ink-muted">
                      {formatOrderDate(order.createdAt)}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                        {getOrderStatusLabel(order.status)}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-bold text-ink">
                      ₹{order.pricing?.total ?? 0}
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        to={`${ROUTES.ADMIN}/orders/${order._id}`}
                        className="font-semibold text-brand hover:underline"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminDashboardPage;

import { useCallback, useEffect, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';

import { ORDER_STATUS, ROUTES } from '../../constants/index.js';
import {
  fetchAdminOrdersRequest,
  updateAdminOrderStatusRequest,
} from '../../features/admin/api/adminApi.js';
import {
  formatOrderDate,
  getOrderStatusLabel,
} from '../../features/orders/utils/orderStatus.js';
import { cx } from '../../lib/cx.js';

const STATUS_FILTERS = [
  { id: 'all', label: 'All Orders' },
  { id: ORDER_STATUS.PENDING, label: 'New / Pending' },
  { id: ORDER_STATUS.CONFIRMED, label: 'Confirmed' },
  { id: ORDER_STATUS.PREPARING, label: 'Preparing' },
  { id: ORDER_STATUS.READY_FOR_PICKUP, label: 'Ready for Pickup' },
  { id: ORDER_STATUS.OUT_FOR_DELIVERY, label: 'Out for Delivery' },
  { id: ORDER_STATUS.DELIVERED, label: 'Delivered' },
  { id: ORDER_STATUS.CANCELLED, label: 'Cancelled' },
];

const NEXT_PRIMARY_STATUS = {
  [ORDER_STATUS.PENDING]: { status: ORDER_STATUS.CONFIRMED, label: 'Confirm' },
  [ORDER_STATUS.CONFIRMED]: { status: ORDER_STATUS.PREPARING, label: 'Start Preparing' },
  [ORDER_STATUS.PREPARING]: { status: ORDER_STATUS.READY_FOR_PICKUP, label: 'Ready' },
  [ORDER_STATUS.READY_FOR_PICKUP]: {
    status: ORDER_STATUS.OUT_FOR_DELIVERY,
    label: 'Out for Delivery',
  },
  [ORDER_STATUS.OUT_FOR_DELIVERY]: { status: ORDER_STATUS.DELIVERED, label: 'Mark Delivered' },
};

export function AdminOrdersPage() {
  const { liveEventTick = 0 } = useOutletContext() || {};
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [date, setDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  const loadOrders = useCallback(async () => {
    try {
      const data = await fetchAdminOrdersRequest({
        status: statusFilter,
        search,
        date,
      });
      setOrders(data.orders ?? []);
      setError('');
    } catch {
      setError('Unable to load orders.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, date]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders, liveEventTick]);

  const handleQuickStatus = async (orderId, nextStatus) => {
    const targetOrder = orders.find((o) => o._id === orderId);
    if (nextStatus === ORDER_STATUS.OUT_FOR_DELIVERY && !targetOrder?.assignedRider) {
      setError('Please assign a delivery rider before marking this order as Out for Delivery.');
      return;
    }
    setUpdatingId(orderId);
    setError('');
    try {
      const data = await updateAdminOrderStatusRequest(orderId, nextStatus);
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to update order status.');
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink">Order Management</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Track, filter, and advance customer orders in real time.
        </p>
      </div>

      {/* Filters & Search */}
      <div className="card-surface space-y-4 rounded-2xl bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <label htmlFor="admin-order-search" className="sr-only">
              Search orders
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              id="admin-order-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Order ID or Customer Name..."
              className="w-full rounded-full border border-black/15 bg-card py-2 pl-10 pr-4 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-order-date" className="sr-only">
              Filter by date
            </label>
            <input
              id="admin-order-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-full border border-black/15 bg-card px-4 py-2 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Order status filters">
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(f.id)}
                className={cx(
                  'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                  active
                    ? 'bg-brand text-cream'
                    : 'border border-black/10 bg-card text-ink/80 hover:border-brand/40 hover:text-brand'
                )}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {error ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="card-surface rounded-2xl bg-white p-8 text-center text-sm text-ink-muted">
          Loading orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="card-surface rounded-2xl bg-white p-8 text-center text-sm text-ink-muted">
          No orders match your current filters.
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="card-surface hidden overflow-x-auto rounded-2xl bg-white p-5 lg:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-black/[0.06] text-xs uppercase text-ink-muted">
                  <th className="py-3 pr-4">Order ID</th>
                  <th className="py-3 pr-4">Customer</th>
                  <th className="py-3 pr-4">Items</th>
                  <th className="py-3 pr-4">Date & Time</th>
                  <th className="py-3 pr-4">Total</th>
                  <th className="py-3 pr-4">Payment</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {orders.map((order) => {
                  const nextAction = NEXT_PRIMARY_STATUS[order.status];
                  const customerName = order.user?.fullName || order.shippingAddress?.fullName;
                  const customerPhone = order.user?.phone || order.shippingAddress?.mobile;

                  return (
                    <tr key={order._id}>
                      <td className="py-3.5 pr-4 font-semibold text-ink">{order.orderNumber}</td>
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-ink">{customerName}</p>
                        <p className="text-xs text-ink-muted">{customerPhone}</p>
                      </td>
                      <td className="max-w-[220px] truncate py-3.5 pr-4 text-xs text-ink-muted">
                        {(order.items ?? []).map((i) => `${i.name} × ${i.quantity}`).join(', ')}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-ink-muted">
                        {formatOrderDate(order.createdAt)}
                      </td>
                      <td className="py-3.5 pr-4 font-bold text-ink">
                        ₹{order.pricing?.total ?? 0}
                      </td>
                      <td className="py-3.5 pr-4 text-xs">
                        <span className="font-semibold uppercase text-ink">
                          {order.paymentMethod}
                        </span>{' '}
                        <span className="capitalize text-ink-muted">({order.paymentStatus})</span>
                      </td>
                      <td className="py-3.5 pr-4">
                        <span className="rounded-full bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand">
                          {getOrderStatusLabel(order.status)}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {nextAction ? (
                            <button
                              type="button"
                              disabled={updatingId === order._id}
                              onClick={() => handleQuickStatus(order._id, nextAction.status)}
                              className="rounded-full bg-gold px-3 py-1 text-xs font-semibold text-ink hover:bg-gold-hover disabled:opacity-50"
                            >
                              {nextAction.label}
                            </button>
                          ) : null}
                          <Link
                            to={`${ROUTES.ADMIN}/orders/${order._id}`}
                            className="inline-flex items-center gap-1 rounded-full border border-brand px-3 py-1 text-xs font-semibold text-brand hover:bg-brand hover:text-cream"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Details
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile / Tablet Cards */}
          <ul className="space-y-3 lg:hidden">
            {orders.map((order) => {
              const nextAction = NEXT_PRIMARY_STATUS[order.status];
              return (
                <li key={order._id} className="card-surface min-w-0 rounded-2xl bg-white p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-ink">{order.orderNumber}</p>
                      <p className="text-xs text-ink-muted">
                        {order.user?.fullName || order.shippingAddress?.fullName} •{' '}
                        {order.user?.phone || order.shippingAddress?.mobile}
                      </p>
                    </div>
                    <span className="rounded-full bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand">
                      {getOrderStatusLabel(order.status)}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-ink-muted">
                    {(order.items ?? []).map((i) => `${i.name} × ${i.quantity}`).join(', ')}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-3">
                    <span className="font-bold text-brand">₹{order.pricing?.total ?? 0}</span>
                    <div className="flex gap-2">
                      {nextAction ? (
                        <button
                          type="button"
                          disabled={updatingId === order._id}
                          onClick={() => handleQuickStatus(order._id, nextAction.status)}
                          className="rounded-full bg-gold px-3 py-1 text-xs font-semibold text-ink"
                        >
                          {nextAction.label}
                        </button>
                      ) : null}
                      <Link
                        to={`${ROUTES.ADMIN}/orders/${order._id}`}
                        className="rounded-full border border-brand px-3 py-1 text-xs font-semibold text-brand"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

export default AdminOrdersPage;

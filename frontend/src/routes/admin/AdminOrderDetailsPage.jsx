import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Bike, MapPin } from 'lucide-react';
import { Link, useOutletContext, useParams } from 'react-router-dom';

import { DELIVERY_STATUS, ORDER_STATUS, ROUTES } from '../../constants/index.js';
import {
  assignOrderToRiderRequest,
  fetchAdminOrderByIdRequest,
  fetchAdminRidersRequest,
  updateAdminOrderStatusRequest,
} from '../../features/admin/api/adminApi.js';
import {
  formatOrderDate,
  getOrderStatusLabel,
} from '../../features/orders/utils/orderStatus.js';
import { cx } from '../../lib/cx.js';

export function AdminOrderDetailsPage() {
  const { id } = useParams();
  const { liveEventTick = 0 } = useOutletContext() || {};
  const [order, setOrder] = useState(null);
  const [allowedNextStatuses, setAllowedNextStatuses] = useState([]);
  const [riders, setRiders] = useState([]);
  const [selectedRiderId, setSelectedRiderId] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [assignSuccess, setAssignSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');

  const loadOrder = useCallback(async () => {
    try {
      const [orderData, ridersData] = await Promise.all([
        fetchAdminOrderByIdRequest(id),
        Promise.resolve()
          .then(() => fetchAdminRidersRequest({ availableOnly: true }))
          .catch(() => ({ riders: [] })),
      ]);
      setOrder(orderData.order);
      setAllowedNextStatuses(orderData.allowedNextStatuses ?? []);
      const riderList = ridersData.riders ?? [];
      setRiders(riderList);
      setSelectedRiderId((prev) =>
        riderList.some((r) => r._id === prev) ? prev : riderList[0]?._id || ''
      );
      setError('');
    } catch {
      setError('Unable to load order details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder, liveEventTick]);

  const handleStatusChange = async (nextStatus) => {
    if (nextStatus === ORDER_STATUS.OUT_FOR_DELIVERY && !order?.assignedRider) {
      setError('Please assign a delivery rider before marking this order as Out for Delivery.');
      return;
    }
    setUpdating(true);
    setError('');
    try {
      const data = await updateAdminOrderStatusRequest(id, nextStatus);
      setOrder(data.order);
      setAllowedNextStatuses(data.allowedNextStatuses ?? []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to update order status.');
    } finally {
      setUpdating(false);
    }
  };

  const handleAssignRider = async () => {
    if (!selectedRiderId) return;
    setAssigning(true);
    setError('');
    setAssignSuccess('');
    try {
      const data = await assignOrderToRiderRequest(id, selectedRiderId);
      setOrder(data.order);
      setAllowedNextStatuses(data.allowedNextStatuses ?? []);
      setAssignSuccess(
        `Order assigned to ${data.order?.assignedRider?.fullName || 'rider'}.`
      );
      const ridersData = await fetchAdminRidersRequest({ availableOnly: true }).catch(() => ({
        riders: [],
      }));
      const nextList = ridersData.riders ?? [];
      setRiders(nextList);
      setSelectedRiderId(nextList[0]?._id || '');
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to assign rider.');
    } finally {
      setAssigning(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-ink-muted">Loading order details...</p>;
  }

  if (!order) {
    return (
      <div className="card-surface rounded-2xl bg-white p-8 text-center">
        <p className="text-sm text-ink-muted">{error || 'Order not found.'}</p>
        <Link
          to={`${ROUTES.ADMIN}/orders`}
          className="mt-4 inline-block text-sm font-semibold text-brand hover:underline"
        >
          Back to Order Management
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`${ROUTES.ADMIN}/orders`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Orders
        </Link>
        <span className="rounded-full bg-brand/10 px-3.5 py-1 text-xs font-semibold text-brand sm:text-sm">
          {getOrderStatusLabel(order.status)}
        </span>
      </div>

      {error ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <div className="card-surface rounded-2xl bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/[0.06] pb-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-ink">{order.orderNumber}</h1>
            <p className="mt-0.5 text-xs text-ink-muted">
              Placed on {formatOrderDate(order.createdAt)}
            </p>
          </div>

          {allowedNextStatuses.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {allowedNextStatuses.map((nextStatus) => {
                const isCancel = nextStatus === ORDER_STATUS.CANCELLED;
                return (
                  <button
                    key={nextStatus}
                    type="button"
                    disabled={updating}
                    onClick={() => handleStatusChange(nextStatus)}
                    className={cx(
                      'rounded-full px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-50 sm:text-sm',
                      isCancel
                        ? 'border border-red-200 text-red-700 hover:bg-red-50'
                        : 'bg-brand text-cream hover:bg-brand/90'
                    )}
                  >
                    Set: {getOrderStatusLabel(nextStatus)}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div>
            <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Customer & Delivery Address
            </h2>
            <p className="mt-2 font-semibold text-ink">
              {order.user?.fullName || order.shippingAddress?.fullName}
            </p>
            {order.user?.email ? (
              <p className="text-xs text-ink-muted">{order.user.email}</p>
            ) : null}
            <p className="mt-1 text-sm text-ink-muted">
              {order.shippingAddress?.houseNo}, {order.shippingAddress?.street}
              {order.shippingAddress?.landmark ? `, ${order.shippingAddress.landmark}` : ''}
            </p>
            <p className="text-sm text-ink-muted">
              {order.shippingAddress?.city}, {order.shippingAddress?.state} —{' '}
              {order.shippingAddress?.pinCode}
            </p>
            <p className="mt-1 text-xs font-medium text-ink">
              Phone: {order.shippingAddress?.mobile || order.user?.phone}
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-brand">
              Payment & Pricing
            </h2>
            <p className="mt-2 text-sm font-semibold uppercase text-ink">
              {order.paymentMethod} ({order.paymentStatus})
            </p>
            <div className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between text-ink-muted">
                <span>Subtotal</span>
                <span>₹{order.pricing?.subtotal ?? 0}</span>
              </div>
              <div className="flex justify-between text-ink-muted">
                <span>Delivery Fee</span>
                <span>
                  {order.pricing?.deliveryFee === 0 ? 'Free' : `₹${order.pricing?.deliveryFee ?? 0}`}
                </span>
              </div>
              <div className="flex justify-between text-ink-muted">
                <span>Taxes</span>
                <span>₹{order.pricing?.taxAmount ?? 0}</span>
              </div>
              {order.pricing?.discount ? (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span>−₹{order.pricing.discount}</span>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-black/[0.06] pt-2 text-base font-bold text-brand">
                <span>Total Payable</span>
                <span>₹{order.pricing?.total ?? 0}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Ordered Items */}
        <div className="mt-6 border-t border-black/[0.06] pt-6">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-brand">
            Ordered Items
          </h2>
          <ul className="mt-3 divide-y divide-black/[0.06]">
            {(order.items ?? []).map((item) => (
              <li
                key={item.cartKey ?? item.dishId}
                className="flex items-center justify-between gap-4 py-2.5 text-sm"
              >
                <div>
                  <p className="font-semibold text-ink">{item.name}</p>
                  <p className="text-xs text-ink-muted">
                    Qty: {item.quantity} × ₹{item.unitPrice}
                  </p>
                </div>
                <p className="font-bold text-ink">₹{item.unitPrice * item.quantity}</p>
              </li>
            ))}
          </ul>
        </div>

        {/* Delivery Rider Assignment */}
        <div className="mt-6 border-t border-black/[0.06] pt-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand">
                <Bike className="h-3.5 w-3.5" aria-hidden="true" />
                Delivery Rider Assignment
              </h2>
              {order.assignedRider ? (
                <div className="mt-2 space-y-1 text-sm">
                  <p className="font-semibold text-ink">
                    {order.assignedRider.fullName}{' '}
                    <span className="ml-1.5 rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-semibold capitalize text-brand">
                      {(order.deliveryStatus || 'assigned').replace(/_/g, ' ')}
                    </span>
                  </p>
                  <p className="text-xs text-ink-muted">
                    {order.assignedRider.phone || order.assignedRider.email}
                  </p>
                  {order.assignedAt ? (
                    <p className="text-xs text-ink-muted">
                      Assigned: {formatOrderDate(order.assignedAt)}
                    </p>
                  ) : null}
                  {order.deliveredAt ? (
                    <p className="text-xs font-medium text-emerald-700">
                      Delivered: {formatOrderDate(order.deliveredAt)}
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="mt-2 text-sm text-ink-muted">No rider assigned yet.</p>
              )}
            </div>

            {order.status !== ORDER_STATUS.DELIVERED &&
            order.status !== ORDER_STATUS.CANCELLED &&
            order.deliveryStatus !== DELIVERY_STATUS.OUT_FOR_DELIVERY &&
            order.deliveryStatus !== DELIVERY_STATUS.DELIVERED ? (
              <div className="space-y-2">
                {assignSuccess ? (
                  <p className="text-xs font-semibold text-emerald-700" role="status">
                    {assignSuccess}
                  </p>
                ) : null}
                {riders.length === 0 ? (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-800">
                    No riders are currently available. Please try again when a rider completes
                    their delivery.
                  </p>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Select delivery rider"
                      value={selectedRiderId}
                      onChange={(e) => setSelectedRiderId(e.target.value)}
                      className="rounded-xl border border-black/10 bg-white px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                    >
                      {riders.map((r) => (
                        <option key={r._id} value={r._id}>
                          {r.fullName} ({r.phone})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={assigning || !selectedRiderId}
                      onClick={handleAssignRider}
                      className="rounded-full bg-gold px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-gold-hover disabled:opacity-50 sm:text-sm"
                    >
                      {assigning
                        ? 'Assigning...'
                        : order.assignedRider
                          ? 'Reassign Rider'
                          : 'Assign Rider'}
                    </button>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>

        {/* Status History */}
        {Array.isArray(order.statusHistory) && order.statusHistory.length > 0 ? (
          <div className="mt-6 border-t border-black/[0.06] pt-6">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-brand">
              Status History
            </h2>
            <ul className="mt-3 space-y-2 text-xs sm:text-sm">
              {order.statusHistory.map((entry, idx) => (
                <li key={`${entry.status}-${idx}`} className="flex justify-between text-ink-muted">
                  <span className="font-semibold text-ink">
                    {getOrderStatusLabel(entry.status)}
                  </span>
                  <span>{formatOrderDate(entry.timestamp)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default AdminOrderDetailsPage;

import { useCallback, useEffect, useState } from 'react';
import { MapPin, PackageCheck, Phone, Truck } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';

import { DELIVERY_STATUS, ORDER_STATUS } from '../../constants/index.js';
import { extractApiErrorMessage } from '../../features/auth/api/authApi.js';
import {
  acceptRiderOrderRequest,
  completeRiderDeliveryRequest,
  fetchRiderOrdersRequest,
  markRiderOutForDeliveryRequest,
  pickupRiderOrderRequest,
} from '../../features/rider/api/riderApi.js';
import {
  formatOrderDate,
  getOrderStatusLabel,
} from '../../features/orders/utils/orderStatus.js';

export function RiderOrdersPage() {
  const { liveEventTick = 0 } = useOutletContext() || {};
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const loadOrders = useCallback(async () => {
    try {
      const data = await fetchRiderOrdersRequest();
      setOrders(data.orders ?? []);
      setError('');
    } catch {
      setError('Unable to load assigned orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders, liveEventTick]);

  const handleAction = async (orderId, actionFn) => {
    setBusyId(orderId);
    setError('');
    try {
      await actionFn(orderId);
      await loadOrders();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to update delivery status.'));
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink">Assigned Orders</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Accept assignments, confirm restaurant pickup, and complete customer deliveries.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </div>
      ) : null}

      {loading ? (
        <p className="text-sm text-ink-muted">Loading assigned orders...</p>
      ) : orders.length === 0 ? (
        <div className="card-surface rounded-2xl bg-white p-10 text-center">
          <Truck className="mx-auto h-8 w-8 text-ink-muted/60" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-ink">No assigned orders</p>
          <p className="mt-1 text-xs text-ink-muted">
            New deliveries assigned by the restaurant will appear here in real time.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const isBusy = busyId === order._id;
            const dStatus = order.deliveryStatus;

            return (
              <div key={order._id} className="card-surface min-w-0 rounded-2xl bg-white p-4 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/[0.06] pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-display text-xl font-bold text-ink">
                        {order.orderNumber}
                      </h2>
                      <span className="rounded-full bg-brand/10 px-3 py-0.5 text-xs font-semibold capitalize text-brand">
                        {(dStatus || 'assigned').replace(/_/g, ' ')}
                      </span>
                      <span className="rounded-full bg-cream px-3 py-0.5 text-xs font-semibold text-ink-muted">
                        Order: {getOrderStatusLabel(order.status)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      Assigned: {formatOrderDate(order.assignedAt || order.createdAt)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-bold text-brand">₹{order.pricing?.total ?? 0}</p>
                    <p className="text-xs font-semibold uppercase text-ink-muted">
                      {order.paymentMethod} ({order.paymentStatus})
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      Customer & Delivery Address
                    </p>
                    <p className="mt-1.5 font-semibold text-ink">
                      {order.shippingAddress?.fullName || order.user?.fullName}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-ink">
                      <Phone className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                      {order.shippingAddress?.mobile || order.user?.phone}
                    </p>
                    <p className="mt-1 text-sm text-ink-muted">
                      {order.shippingAddress?.houseNo}, {order.shippingAddress?.street}
                      {order.shippingAddress?.landmark
                        ? `, ${order.shippingAddress.landmark}`
                        : ''}
                    </p>
                    <p className="text-sm text-ink-muted">
                      {order.shippingAddress?.city}, {order.shippingAddress?.state} —{' '}
                      {order.shippingAddress?.pinCode}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-brand">
                      Ordered Items
                    </p>
                    <ul className="mt-1.5 space-y-1 text-sm">
                      {(order.items ?? []).map((item) => (
                        <li
                          key={item.cartKey ?? item.dishId}
                          className="flex justify-between text-ink"
                        >
                          <span>
                            {item.quantity} × {item.name}
                          </span>
                          <span className="font-semibold">₹{item.unitPrice * item.quantity}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Delivery Workflow Action */}
                <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-black/[0.06] pt-4">
                  {dStatus === DELIVERY_STATUS.ASSIGNED ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleAction(order._id, acceptRiderOrderRequest)}
                      className="rounded-full bg-brand px-5 py-2 text-xs font-semibold text-cream hover:bg-brand/90 disabled:opacity-50 sm:text-sm"
                    >
                      Accept Assignment
                    </button>
                  ) : null}

                  {dStatus === DELIVERY_STATUS.ACCEPTED ? (
                    <button
                      type="button"
                      disabled={isBusy || order.status !== ORDER_STATUS.READY_FOR_PICKUP}
                      onClick={() => handleAction(order._id, pickupRiderOrderRequest)}
                      className="rounded-full bg-gold px-5 py-2 text-xs font-semibold text-ink hover:bg-gold-hover disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                    >
                      {order.status === ORDER_STATUS.READY_FOR_PICKUP
                        ? 'Confirm Pickup'
                        : 'Waiting for Kitchen (Ready for Pickup)'}
                    </button>
                  ) : null}

                  {dStatus === DELIVERY_STATUS.PICKED_UP ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleAction(order._id, markRiderOutForDeliveryRequest)}
                      className="rounded-full bg-brand px-5 py-2 text-xs font-semibold text-cream hover:bg-brand/90 disabled:opacity-50 sm:text-sm"
                    >
                      Mark Out for Delivery
                    </button>
                  ) : null}

                  {dStatus === DELIVERY_STATUS.OUT_FOR_DELIVERY ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleAction(order._id, completeRiderDeliveryRequest)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-brand px-5 py-2 text-xs font-semibold text-cream hover:bg-brand/90 disabled:opacity-50 sm:text-sm"
                    >
                      <PackageCheck className="h-4 w-4" aria-hidden="true" />
                      Confirm Delivery
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default RiderOrdersPage;

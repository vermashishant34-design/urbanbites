import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Bike, Clock, MapPin, Phone, RefreshCw } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';

import { Button } from '../../components/ui/Button.jsx';
import { Container } from '../../components/ui/Container.jsx';
import { SafeImage } from '../../components/ui/SafeImage.jsx';
import { ROLES, ROUTES } from '../../constants/index.js';
import { useAuth } from '../../features/auth/context/AuthContext.jsx';
import { fetchOrderByIdRequest } from '../../features/checkout/api/checkoutApi.js';
import { OrderProgressTracker } from '../../features/orders/components/OrderProgressTracker.jsx';
import {
  formatOrderDate,
  getOrderStatusLabel,
  isOrderActive,
} from '../../features/orders/utils/orderStatus.js';
import { createSocket } from '../../lib/socket.js';

const POLL_INTERVAL_MS = 30000;

/**
 * Customer Order Tracking page (`/orders/:id/track`).
 * Subscribes to authenticated Socket.IO updates for the customer's own order
 * with a safe API refresh & polling fallback.
 */
export function OrderTrackingPage() {
  const { id } = useParams();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const [order, setOrder] = useState(location.state?.order ?? null);
  const [loading, setLoading] = useState(!location.state?.order);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadOrder = useCallback(
    async (isManual = false) => {
      if (!id) return;
      if (isManual) setRefreshing(true);
      try {
        const data = await fetchOrderByIdRequest(id);
        setOrder(data.order);
        setErrorMsg('');
      } catch {
        setErrorMsg('Unable to load order tracking details.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id]
  );

  useEffect(() => {
    loadOrder(false);
  }, [loadOrder]);

  const activeOrderId = order?._id;
  const activeOrderStatus = order?.status;

  // Real-time Socket.IO subscription + polling fallback for active orders
  useEffect(() => {
    if (!isAuthenticated || !id || !activeOrderId || !isOrderActive(activeOrderStatus)) {
      return undefined;
    }

    const socket = createSocket({ role: ROLES.CUSTOMER });

    const handleStatusUpdate = (payload) => {
      if (!payload || payload.orderId !== String(id)) return;
      setOrder((prev) =>
        prev
          ? {
              ...prev,
              status: payload.status ?? prev.status,
              statusHistory: payload.statusHistory ?? prev.statusHistory,
              paymentStatus: payload.paymentStatus ?? prev.paymentStatus,
              deliveryStatus: payload.deliveryStatus ?? prev.deliveryStatus,
              assignedRider: payload.assignedRider ?? prev.assignedRider,
            }
          : prev
      );
    };

    const handleConnect = () => {
      socket.emit('order:subscribe', String(id));
    };

    socket.on('connect', handleConnect);
    socket.on('order:status_updated', handleStatusUpdate);
    socket.connect();

    const pollTimer = window.setInterval(() => {
      loadOrder(false);
    }, POLL_INTERVAL_MS);

    return () => {
      window.clearInterval(pollTimer);
      socket.emit('order:unsubscribe', String(id));
      socket.off('connect', handleConnect);
      socket.off('order:status_updated', handleStatusUpdate);
      socket.disconnect();
    };
  }, [isAuthenticated, id, activeOrderId, activeOrderStatus, loadOrder]);

  if (loading) {
    return (
      <section className="bg-cream py-12">
        <Container>
          <p className="text-center text-sm text-ink-muted">Loading order tracking...</p>
        </Container>
      </section>
    );
  }

  if (!order) {
    return (
      <section className="page-leaf-edge bg-cream py-12">
        <Container>
          <div className="card-surface mx-auto max-w-md rounded-2xl bg-white p-8 text-center">
            <h1 className="font-display text-2xl font-bold text-ink">Order not found</h1>
            {errorMsg ? <p className="mt-2 text-sm text-ink-muted">{errorMsg}</p> : null}
            <Button as={Link} to={ROUTES.ORDERS} variant="primary" size="md" className="mt-6">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to My Orders
            </Button>
          </div>
        </Container>
      </section>
    );
  }

  const statusLabel = getOrderStatusLabel(order.status);
  const items = order.items ?? [];

  return (
    <section className="page-leaf-edge bg-cream py-8 sm:py-12">
      <Container>
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to={ROUTES.ORDERS}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to My Orders
            </Link>

            <button
              type="button"
              onClick={() => loadOrder(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-white px-4 py-1.5 text-xs font-semibold text-brand transition-colors hover:bg-brand hover:text-cream disabled:opacity-60 sm:text-sm"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh Status
            </button>
          </div>

          {errorMsg ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 sm:text-sm"
            >
              {errorMsg}
            </div>
          ) : null}

          {/* Header & Progress Stepper */}
          <div className="card-surface rounded-2xl bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/[0.06] pb-5">
              <div>
                <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                  Track Order
                </h1>
                <p className="mt-1 text-sm text-ink-muted">
                  Order Number:{' '}
                  <span className="font-semibold text-ink">{order.orderNumber}</span>
                </p>
                {order.createdAt ? (
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Placed on {formatOrderDate(order.createdAt)}
                  </p>
                ) : null}
                {order.assignedRider?.fullName ? (
                  <div className="mt-2.5 inline-flex flex-wrap items-center gap-2 rounded-xl bg-cream px-3.5 py-2 text-sm font-semibold text-ink">
                    <span className="inline-flex items-center gap-1.5">
                      <Bike className="h-4 w-4 text-brand" aria-hidden="true" />
                      Delivery Partner: {order.assignedRider.fullName}
                    </span>
                    {order.assignedRider.phone ? (
                      <a
                        href={`tel:${order.assignedRider.phone}`}
                        className="inline-flex items-center gap-1 text-brand hover:underline"
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        {order.assignedRider.phone}
                      </a>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div className="text-left sm:text-right">
                <span className="inline-flex rounded-full bg-brand/10 px-3.5 py-1 text-xs font-semibold text-brand sm:text-sm">
                  {statusLabel}
                </span>
                {order.estimatedDeliveryTime ? (
                  <p className="mt-2 inline-flex items-center gap-1 text-xs text-ink-muted sm:justify-end">
                    <Clock className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    Est. Delivery: {order.estimatedDeliveryTime}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="mt-6">
              <OrderProgressTracker order={order} />
            </div>
          </div>

          {/* Delivery Address, Payment & Items */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="card-surface min-w-0 rounded-2xl bg-white p-5 sm:p-6">
              <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                Delivery Address
              </h2>
              <p className="mt-2 font-semibold text-ink">{order.shippingAddress?.fullName}</p>
              <p className="text-sm text-ink-muted">
                {order.shippingAddress?.houseNo}, {order.shippingAddress?.street}
                {order.shippingAddress?.landmark ? `, ${order.shippingAddress.landmark}` : ''}
              </p>
              <p className="text-sm text-ink-muted">
                {order.shippingAddress?.city}, {order.shippingAddress?.state} —{' '}
                {order.shippingAddress?.pinCode}
              </p>
              {order.shippingAddress?.mobile ? (
                <p className="mt-1 text-xs text-ink-muted">
                  Mobile: {order.shippingAddress.mobile}
                </p>
              ) : null}
            </div>

            <div className="card-surface min-w-0 rounded-2xl bg-white p-5 sm:p-6">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-brand">
                Payment Summary
              </h2>
              <p className="mt-2 text-sm font-semibold uppercase text-ink">
                Method: {order.paymentMethod}
              </p>
              <p className="text-sm capitalize text-ink-muted">
                Payment Status: {order.paymentStatus}
              </p>
              <p className="mt-3 border-t border-black/[0.06] pt-3 text-lg font-bold text-brand">
                Total Payable: ₹{order.pricing?.total ?? 0}
              </p>
            </div>
          </div>

          {/* Ordered Products */}
          <div className="card-surface min-w-0 rounded-2xl bg-white p-5 sm:p-6">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-brand">
              Ordered Items
            </h2>
            <ul className="mt-3 divide-y divide-black/[0.06]">
              {items.map((item) => (
                <li
                  key={item.cartKey ?? item.dishId}
                  className="flex items-center gap-4 py-3"
                >
                  <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg">
                    <SafeImage
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">{item.name}</p>
                    <p className="text-xs text-ink-muted">
                      Quantity: {item.quantity} × ₹{item.unitPrice}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-bold text-ink">
                    ₹{item.unitPrice * item.quantity}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}

export default OrderTrackingPage;

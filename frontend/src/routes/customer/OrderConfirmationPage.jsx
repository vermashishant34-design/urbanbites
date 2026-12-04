import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, MapPin, Navigation } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';

import { Button } from '../../components/ui/Button.jsx';
import { Container } from '../../components/ui/Container.jsx';
import { SafeImage } from '../../components/ui/SafeImage.jsx';
import { ROUTES } from '../../constants/index.js';
import { fetchOrderByIdRequest } from '../../features/checkout/api/checkoutApi.js';
import {
  formatOrderDate,
  getOrderStatusLabel,
  isOrderActive,
} from '../../features/orders/utils/orderStatus.js';

export function OrderConfirmationPage() {
  const { id } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order ?? null);
  const [loading, setLoading] = useState(!location.state?.order);

  useEffect(() => {
    if (order || !id) return undefined;

    let active = true;
    fetchOrderByIdRequest(id)
      .then((data) => {
        if (active) setOrder(data.order);
      })
      .catch(() => {
        if (active) setOrder(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, order]);

  if (loading) {
    return (
      <section className="bg-cream py-12">
        <Container>
          <p className="text-center text-sm text-ink-muted">Loading order details...</p>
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
            <Button as={Link} to={ROUTES.ORDERS} variant="primary" size="md" className="mt-6">
              Back to My Orders
            </Button>
          </div>
        </Container>
      </section>
    );
  }

  const activeOrder = isOrderActive(order.status);
  const statusLabel = getOrderStatusLabel(order.status);
  const items = order.items ?? [];

  return (
    <section className="page-leaf-edge bg-cream py-10 sm:py-14">
      <Container>
        <div className="mx-auto min-w-0 max-w-3xl">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Link
              to={ROUTES.ORDERS}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to My Orders
            </Link>
            {activeOrder ? (
              <Button
                as={Link}
                to={`${ROUTES.ORDERS}/${order._id}/track`}
                state={{ order }}
                variant="gold"
                size="sm"
              >
                <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                Track Order
              </Button>
            ) : null}
          </div>

          <div className="card-surface rounded-2xl bg-white p-6 sm:p-8">
            <div className="flex flex-col items-center text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-brand">
                <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
              </span>
              <h1 className="mt-4 font-display text-3xl font-bold text-ink">
                {location.state?.fromHistory ? 'Order Details' : 'Order Confirmed!'}
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                Order Number: <span className="font-semibold text-ink">{order.orderNumber}</span>
              </p>
              {order.createdAt ? (
                <p className="mt-0.5 text-xs text-ink-muted">
                  Placed on {formatOrderDate(order.createdAt)}
                </p>
              ) : null}
              <span className="mt-3 inline-flex rounded-full bg-brand/10 px-3.5 py-1 text-xs font-semibold text-brand">
                {statusLabel}
              </span>
            </div>

            {/* Ordered Items Snapshot */}
            {items.length > 0 ? (
              <div className="mt-6 border-t border-black/[0.06] pt-6">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-brand">
                  Ordered Items ({items.reduce((sum, i) => sum + i.quantity, 0)})
                </h2>
                <ul className="mt-3 divide-y divide-black/[0.06]">
                  {items.map((item) => {
                    const customizationEntries = item.customizations
                      ? Object.entries(item.customizations).filter(([, val]) =>
                          Array.isArray(val) ? val.length > 0 : Boolean(val)
                        )
                      : [];
                    return (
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
                          <p className="break-words text-sm font-semibold text-ink">{item.name}</p>
                          {customizationEntries.length > 0 ? (
                            <p className="text-xs text-ink-muted">
                              {customizationEntries
                                .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
                                .join(' • ')}
                            </p>
                          ) : null}
                          <p className="text-xs text-ink-muted">
                            Qty: {item.quantity} × ₹{item.unitPrice}
                          </p>
                        </div>
                        <p className="shrink-0 text-sm font-bold text-ink">
                          ₹{item.unitPrice * item.quantity}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {/* Address & Payment */}
            <div className="mt-6 grid gap-6 border-t border-black/[0.06] pt-6 text-sm sm:grid-cols-2">
              <div className="min-w-0">
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  Delivery Address
                </h2>
                <p className="mt-1.5 font-semibold text-ink">{order.shippingAddress?.fullName}</p>
                <p className="text-ink-muted">
                  {order.shippingAddress?.houseNo}, {order.shippingAddress?.street}
                  {order.shippingAddress?.landmark ? `, ${order.shippingAddress.landmark}` : ''}
                </p>
                <p className="text-ink-muted">
                  {order.shippingAddress?.city}, {order.shippingAddress?.state} —{' '}
                  {order.shippingAddress?.pinCode}
                </p>
                {order.shippingAddress?.mobile ? (
                  <p className="mt-1 text-xs text-ink-muted">
                    Mobile: {order.shippingAddress.mobile}
                  </p>
                ) : null}
              </div>

              <div className="min-w-0">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-brand">
                  Payment & Pricing
                </h2>
                <p className="mt-1.5 font-semibold uppercase text-ink">{order.paymentMethod}</p>
                <p className="text-ink-muted capitalize">
                  Payment Status: {order.paymentStatus}
                </p>
                {order.razorpayPaymentId ? (
                  <p className="mt-0.5 break-all text-xs text-ink-muted">
                    Transaction ID: {order.razorpayPaymentId}
                  </p>
                ) : null}

                <div className="mt-3 space-y-1 border-t border-black/[0.06] pt-2 text-xs sm:text-sm">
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
                  <div className="flex justify-between pt-1 text-base font-bold text-brand">
                    <span>Total Paid / Payable</span>
                    <span>₹{order.pricing?.total ?? 0}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3 border-t border-black/[0.06] pt-6">
              <Button as={Link} to={ROUTES.MENU} variant="primary" size="md">
                Continue Shopping
              </Button>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

export default OrderConfirmationPage;

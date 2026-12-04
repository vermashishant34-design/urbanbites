import { useState } from 'react';
import { ArrowLeft, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';

import { Button } from '../../components/ui/Button.jsx';
import { Container } from '../../components/ui/Container.jsx';
import { SafeImage } from '../../components/ui/SafeImage.jsx';
import { ROUTES } from '../../constants/index.js';
import { useAuth } from '../../features/auth/context/AuthContext.jsx';

/**
 * Customer Cart page displaying the authenticated customer's persisted cart
 * items with quantity controls, item removal, and backend-synced totals.
 */
export function CartPage() {
  const { isAuthenticated, isLoading } = useAuth();
  const {
    cartItems = [],
    cartSubtotal,
    updateCartItemQuantity,
    removeCartItem,
  } = useOutletContext() || {};
  const [busyKey, setBusyKey] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponFeedback, setCouponFeedback] = useState({ type: '', text: '' });

  if (isLoading) {
    return (
      <section className="bg-cream py-12">
        <Container>
          <p className="text-center text-sm text-ink-muted">Loading your cart...</p>
        </Container>
      </section>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className="page-leaf-edge bg-cream py-12 sm:py-16">
        <Container>
          <div className="card-surface mx-auto max-w-md rounded-2xl bg-white p-6 text-center sm:p-8">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
              <ShoppingBag className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="mt-4 font-display text-2xl font-bold text-ink">Your Cart</h1>
            <p className="mt-2 text-sm text-ink-muted">
              Log in or create an account to view and save your cart items.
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

  const subtotal =
    typeof cartSubtotal === 'number'
      ? cartSubtotal
      : cartItems.reduce(
          (sum, item) => sum + (item.unitPrice ?? item.price ?? 0) * item.quantity,
          0
        );

  const computeCouponDiscount = (code, baseSubtotal) => {
    if (!code || baseSubtotal <= 0) return 0;
    if (code === 'WELCOME50') return Math.min(100, Math.round(baseSubtotal * 0.5));
    if (code === 'URBAN10') return Math.round(baseSubtotal * 0.1);
    return 0;
  };

  const discountAmount = computeCouponDiscount(appliedCoupon, subtotal);
  const totalAfterDiscount = Math.max(0, subtotal - discountAmount);

  const handleApplyCoupon = (event) => {
    event.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponFeedback({ type: 'error', text: 'Please enter a coupon code.' });
      return;
    }
    if (code !== 'WELCOME50' && code !== 'URBAN10') {
      setCouponFeedback({ type: 'error', text: 'Invalid coupon code. Try WELCOME50 or URBAN10.' });
      return;
    }
    setAppliedCoupon(code);
    setCouponInput('');
    setCouponFeedback({ type: 'success', text: `Coupon ${code} applied!` });
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponFeedback({ type: '', text: '' });
  };

  const handleQuantityChange = async (cartKey, nextQuantity) => {
    if (nextQuantity < 1 || !updateCartItemQuantity) return;
    setBusyKey(cartKey);
    setErrorMsg('');
    try {
      await updateCartItemQuantity(cartKey, nextQuantity);
    } catch {
      setErrorMsg('Unable to update item quantity. Please try again.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleRemove = async (cartKey) => {
    if (!removeCartItem) return;
    setBusyKey(cartKey);
    setErrorMsg('');
    try {
      await removeCartItem(cartKey);
    } catch {
      setErrorMsg('Unable to remove item from cart. Please try again.');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <section className="page-leaf-edge bg-cream py-10 sm:py-14">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">Your Cart</h1>
          <Link
            to={ROUTES.MENU}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Browse Menu
          </Link>
        </div>

        {errorMsg ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 sm:text-sm"
          >
            {errorMsg}
          </div>
        ) : null}

        {cartItems.length === 0 ? (
          <div className="card-surface mx-auto mt-8 max-w-md rounded-2xl bg-white p-8 text-center">
            <p className="text-sm text-ink-muted">Your cart is currently empty.</p>
            <Button as={Link} to={ROUTES.MENU} variant="primary" size="md" className="mt-5">
              Explore Menu
            </Button>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
            <ul className="min-w-0 space-y-4">
              {cartItems.map((item) => {
                const key = item.cartKey ?? item.dishId ?? item.id;
                const unitPrice = item.unitPrice ?? item.price ?? 0;
                const itemSubtotal = unitPrice * item.quantity;
                const isBusy = busyKey === key;
                const customizationEntries = item.customizations
                  ? Object.entries(item.customizations).filter(([, val]) =>
                      Array.isArray(val) ? val.length > 0 : Boolean(val)
                    )
                  : [];

                return (
                  <li
                    key={key}
                    className="card-surface flex min-w-0 flex-col gap-4 rounded-2xl bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3 sm:gap-4">
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl sm:w-24">
                        <SafeImage
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h2 className="break-words text-base font-semibold text-ink">{item.name}</h2>
                        {customizationEntries.length > 0 ? (
                          <p className="mt-1 text-xs text-ink-muted">
                            {customizationEntries
                              .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
                              .join(' • ')}
                          </p>
                        ) : null}
                        <p className="mt-1 text-xs text-ink-muted sm:text-sm">
                          Unit Price: ₹{unitPrice}
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-ink">
                          Subtotal: ₹{itemSubtotal}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-3 sm:flex-nowrap sm:gap-4 sm:border-t-0 sm:pt-0">
                      {/* Quantity selector */}
                      <div
                        className="inline-flex items-center rounded-full border border-black/15 bg-card px-1.5 py-1"
                        role="group"
                        aria-label={`Quantity for ${item.name}`}
                      >
                        <button
                          type="button"
                          onClick={() => handleQuantityChange(key, item.quantity - 1)}
                          disabled={item.quantity <= 1 || isBusy}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:w-8"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span
                          data-testid={`cart-qty-${key}`}
                          className="min-w-8 text-center text-sm font-bold text-ink"
                        >
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQuantityChange(key, item.quantity + 1)}
                          disabled={isBusy}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:w-8"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Remove button */}
                      <button
                        type="button"
                        onClick={() => handleRemove(key)}
                        disabled={isBusy}
                        aria-label={`Remove ${item.name} from cart`}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <aside className="card-surface h-fit min-w-0 rounded-2xl bg-white p-4 sm:p-6">
              <h2 className="font-display text-xl font-bold text-ink">Order Summary</h2>

              {/* Apply Coupon Section */}
              <div className="mt-4 border-t border-black/[0.06] pt-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand">
                  <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                  Apply Coupon
                </p>
                {appliedCoupon ? (
                  <div className="mt-2 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900">
                    <span>
                      {appliedCoupon} (−₹{discountAmount})
                    </span>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      aria-label="Remove coupon"
                      className="rounded-full p-0.5 text-emerald-800 hover:bg-emerald-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="mt-2 flex gap-2">
                    <label htmlFor="cart-coupon" className="sr-only">
                      Coupon code
                    </label>
                    <input
                      id="cart-coupon"
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value);
                        if (couponFeedback.text) setCouponFeedback({ type: '', text: '' });
                      }}
                      placeholder="WELCOME50 or URBAN10"
                      className="min-w-0 flex-1 rounded-full border border-black/15 bg-card px-3.5 py-2 text-xs uppercase text-ink placeholder:normal-case placeholder:text-ink-muted/70 focus:border-brand focus:bg-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="shrink-0 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-cream transition-colors hover:bg-brand/90"
                    >
                      Apply
                    </button>
                  </form>
                )}
                {couponFeedback.text ? (
                  <p
                    role={couponFeedback.type === 'error' ? 'alert' : 'status'}
                    className={`mt-1.5 text-xs font-medium ${
                      couponFeedback.type === 'error' ? 'text-red-700' : 'text-emerald-700'
                    }`}
                  >
                    {couponFeedback.text}
                  </p>
                ) : null}
              </div>

              <div className="mt-4 space-y-2 border-t border-black/[0.06] pt-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">Subtotal</span>
                  <span className="font-semibold text-ink">₹{subtotal}</span>
                </div>
                {discountAmount > 0 ? (
                  <div className="flex items-center justify-between text-emerald-700">
                    <span>Coupon Discount</span>
                    <span className="font-semibold">−₹{discountAmount}</span>
                  </div>
                ) : null}
                <div className="flex items-center justify-between border-t border-black/[0.06] pt-2 text-base">
                  <span className="font-semibold text-ink">Total</span>
                  <span data-testid="cart-total" className="text-lg font-bold text-ink">
                    ₹{totalAfterDiscount}
                  </span>
                </div>
              </div>
              <Button as={Link} to={ROUTES.CHECKOUT} variant="gold" size="md" className="mt-6 w-full">
                Proceed to Checkout
              </Button>
              <Button as={Link} to={ROUTES.MENU} variant="primary" size="md" className="mt-3 w-full">
                Add More Dishes
              </Button>
            </aside>
          </div>
        )}
      </Container>
    </section>
  );
}

export default CartPage;

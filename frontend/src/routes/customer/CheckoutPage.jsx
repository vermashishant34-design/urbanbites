import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';

import { Button } from '../../components/ui/Button.jsx';
import { Container } from '../../components/ui/Container.jsx';
import { SafeImage } from '../../components/ui/SafeImage.jsx';
import { ROUTES } from '../../constants/index.js';
import { extractApiErrorMessage } from '../../features/auth/api/authApi.js';
import { useAuth } from '../../features/auth/context/AuthContext.jsx';
import {
  fetchAddressesRequest,
  placeOrderRequest,
} from '../../features/checkout/api/checkoutApi.js';
import { cx } from '../../lib/cx.js';

const INDIAN_MOBILE_REGEX = /^(?:\+?91[\s-]?)?[6-9]\d{9}$/;
const INDIAN_PIN_REGEX = /^[1-9]\d{5}$/;

const EMPTY_ADDRESS = {
  fullName: '',
  mobile: '',
  houseNo: '',
  street: '',
  landmark: '',
  city: '',
  state: '',
  pinCode: '',
};

function validateAddress(addr) {
  const errors = {};
  if (!addr.fullName.trim() || addr.fullName.trim().length < 2) {
    errors.fullName = 'Full name is required.';
  }
  if (!INDIAN_MOBILE_REGEX.test(addr.mobile.replace(/\s+/g, ''))) {
    errors.mobile = 'Enter a valid 10-digit Indian mobile number.';
  }
  if (!addr.houseNo.trim()) {
    errors.houseNo = 'House / Flat number is required.';
  }
  if (!addr.street.trim() || addr.street.trim().length < 2) {
    errors.street = 'Street / Area is required.';
  }
  if (!addr.city.trim() || addr.city.trim().length < 2) {
    errors.city = 'City is required.';
  }
  if (!addr.state.trim() || addr.state.trim().length < 2) {
    errors.state = 'State is required.';
  }
  if (!INDIAN_PIN_REGEX.test(addr.pinCode.trim())) {
    errors.pinCode = 'Enter a valid 6-digit Indian PIN code.';
  }
  return errors;
}

export function CheckoutPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { cartItems = [], cartSubtotal = 0, refreshCart } = useOutletContext() || {};

  const [addresses, setAddresses] = useState([]);
  const [addressesLoading, setAddressesLoading] = useState(true);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [newAddress, setNewAddress] = useState(() => ({
    ...EMPTY_ADDRESS,
    fullName: user?.fullName || '',
    mobile: user?.phone || '',
  }));
  const [addressErrors, setAddressErrors] = useState({});

  useEffect(() => {
    if (!user) return;
    setNewAddress((prev) => ({
      ...prev,
      fullName: prev.fullName || user.fullName || '',
      mobile: prev.mobile || user.phone || '',
    }));
  }, [user]);

  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const idempotencyKeyRef = useRef(`ck-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  useEffect(() => {
    if (!isAuthenticated) {
      setAddressesLoading(false);
      return undefined;
    }

    let active = true;
    fetchAddressesRequest()
      .then((data) => {
        if (!active) return;
        const list = data?.addresses ?? [];
        setAddresses(list);
        if (list.length > 0) {
          setSelectedAddressId(list[0]._id);
          setUseNewAddress(false);
        } else {
          setUseNewAddress(true);
        }
      })
      .catch(() => {
        if (active) setUseNewAddress(true);
      })
      .finally(() => {
        if (active) setAddressesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const pricing = useMemo(() => {
    const subtotal =
      typeof cartSubtotal === 'number'
        ? cartSubtotal
        : cartItems.reduce(
            (sum, item) => sum + (item.unitPrice ?? item.price ?? 0) * item.quantity,
            0
          );
    const deliveryFee = subtotal === 0 || subtotal >= 499 ? 0 : 40;
    const taxAmount = Math.round(subtotal * 0.05);
    const total = subtotal + deliveryFee + taxAmount;
    return { subtotal, deliveryFee, taxAmount, discount: 0, total };
  }, [cartItems, cartSubtotal]);

  if (authLoading || addressesLoading) {
    return (
      <section className="bg-cream py-12">
        <Container>
          <p className="text-center text-sm text-ink-muted">Loading checkout...</p>
        </Container>
      </section>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className="page-leaf-edge bg-cream py-12 sm:py-16">
        <Container>
          <div className="card-surface mx-auto max-w-md rounded-2xl bg-white p-6 text-center sm:p-8">
            <h1 className="font-display text-2xl font-bold text-ink">Checkout</h1>
            <p className="mt-2 text-sm text-ink-muted">
              Please log in or create an account to complete your order.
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

  if (cartItems.length === 0) {
    return (
      <section className="page-leaf-edge bg-cream py-12 sm:py-16">
        <Container>
          <div className="card-surface mx-auto max-w-md rounded-2xl bg-white p-8 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
              <ShoppingBag className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="mt-4 font-display text-2xl font-bold text-ink">Your cart is empty</h1>
            <p className="mt-2 text-sm text-ink-muted">
              Add some delicious dishes before proceeding to checkout.
            </p>
            <Button as={Link} to={ROUTES.MENU} variant="primary" size="md" className="mt-6">
              Browse Menu
            </Button>
          </div>
        </Container>
      </section>
    );
  }

  const updateAddressField = (field) => (event) => {
    setNewAddress((prev) => ({ ...prev, [field]: event.target.value }));
    if (addressErrors[field]) {
      setAddressErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (submitError) setSubmitError('');
  };

  const handlePlaceOrder = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitError('');

    if (useNewAddress || !selectedAddressId) {
      const errors = validateAddress(newAddress);
      if (Object.keys(errors).length > 0) {
        setAddressErrors(errors);
        return;
      }
    }

    setSubmitting(true);

    try {
      const payload = {
        paymentMethod,
        idempotencyKey: idempotencyKeyRef.current,
        ...(useNewAddress || !selectedAddressId
          ? {
              newAddress: {
                fullName: newAddress.fullName.trim(),
                mobile: newAddress.mobile.trim(),
                houseNo: newAddress.houseNo.trim(),
                street: newAddress.street.trim(),
                landmark: newAddress.landmark.trim(),
                city: newAddress.city.trim(),
                state: newAddress.state.trim(),
                pinCode: newAddress.pinCode.trim(),
              },
            }
          : { addressId: selectedAddressId }),
      };

      const data = await placeOrderRequest(payload);
      await refreshCart?.();
      navigate(`/orders/${data.order._id}`, {
        replace: true,
        state: { order: data.order },
      });
    } catch (error) {
      setSubmitError(
        extractApiErrorMessage(error, 'Unable to place your order. Please try again.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-leaf-edge bg-cream py-8 sm:py-12">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">Checkout</h1>
          <Link
            to={ROUTES.CART}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Cart
          </Link>
        </div>

        {submitError ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 sm:text-sm"
          >
            {submitError}
          </div>
        ) : null}

        <form onSubmit={handlePlaceOrder} noValidate className="mt-6 grid gap-8 lg:grid-cols-[1fr_400px]">
          <div className="min-w-0 space-y-6">
            {/* A. Delivery Address */}
            <div className="card-surface rounded-2xl bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ink">
                  <MapPin className="h-5 w-5 text-brand" aria-hidden="true" />
                  Delivery Address
                </h2>
                {addresses.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setUseNewAddress((v) => !v);
                      setAddressErrors({});
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline sm:text-sm"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    {useNewAddress ? 'Use Saved Address' : 'Add New Address'}
                  </button>
                ) : null}
              </div>

              {!useNewAddress && addresses.length > 0 ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {addresses.map((addr) => {
                    const selected = selectedAddressId === addr._id;
                    return (
                      <label
                        key={addr._id}
                        className={cx(
                          'flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors',
                          selected
                            ? 'border-brand bg-brand/[0.04]'
                            : 'border-black/10 bg-card hover:border-brand/40'
                        )}
                      >
                        <input
                          type="radio"
                          name="savedAddress"
                          value={addr._id}
                          checked={selected}
                          onChange={() => setSelectedAddressId(addr._id)}
                          className="mt-1 h-4 w-4 text-brand focus:ring-brand/30"
                        />
                        <div className="min-w-0 text-xs sm:text-sm">
                          <p className="font-semibold text-ink">{addr.fullName}</p>
                          <p className="mt-0.5 text-ink-muted">
                            {addr.houseNo}, {addr.street}
                            {addr.landmark ? `, ${addr.landmark}` : ''}
                          </p>
                          <p className="text-ink-muted">
                            {addr.city}, {addr.state} — {addr.pinCode}
                          </p>
                          <p className="mt-1 font-medium text-ink">Mobile: {addr.mobile}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="addr-name" className="block text-xs font-semibold text-ink">
                      Full Name
                    </label>
                    <input
                      id="addr-name"
                      type="text"
                      value={newAddress.fullName}
                      onChange={updateAddressField('fullName')}
                      placeholder="Aarav Sharma"
                      className="mt-1 w-full rounded-xl border border-black/15 bg-card px-3.5 py-2 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                    />
                    {addressErrors.fullName ? (
                      <p className="mt-1 text-xs text-red-700">{addressErrors.fullName}</p>
                    ) : null}
                  </div>

                  <div>
                    <label htmlFor="addr-mobile" className="block text-xs font-semibold text-ink">
                      Mobile Number
                    </label>
                    <input
                      id="addr-mobile"
                      type="tel"
                      value={newAddress.mobile}
                      onChange={updateAddressField('mobile')}
                      placeholder="9876543210"
                      className="mt-1 w-full rounded-xl border border-black/15 bg-card px-3.5 py-2 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                    />
                    {addressErrors.mobile ? (
                      <p className="mt-1 text-xs text-red-700">{addressErrors.mobile}</p>
                    ) : null}
                  </div>

                  {user?.email ? (
                    <div className="sm:col-span-2">
                      <label htmlFor="addr-email" className="block text-xs font-semibold text-ink">
                        Email Address
                      </label>
                      <input
                        id="addr-email"
                        type="email"
                        value={user.email}
                        readOnly
                        className="mt-1 w-full cursor-not-allowed rounded-xl border border-black/10 bg-black/[0.03] px-3.5 py-2 text-sm text-ink-muted focus:outline-none"
                      />
                    </div>
                  ) : null}

                  <div>
                    <label htmlFor="addr-house" className="block text-xs font-semibold text-ink">
                      House / Flat Number
                    </label>
                    <input
                      id="addr-house"
                      type="text"
                      value={newAddress.houseNo}
                      onChange={updateAddressField('houseNo')}
                      placeholder="B-402"
                      className="mt-1 w-full rounded-xl border border-black/15 bg-card px-3.5 py-2 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                    />
                    {addressErrors.houseNo ? (
                      <p className="mt-1 text-xs text-red-700">{addressErrors.houseNo}</p>
                    ) : null}
                  </div>

                  <div>
                    <label htmlFor="addr-street" className="block text-xs font-semibold text-ink">
                      Street / Area
                    </label>
                    <input
                      id="addr-street"
                      type="text"
                      value={newAddress.street}
                      onChange={updateAddressField('street')}
                      placeholder="MG Road, Indiranagar"
                      className="mt-1 w-full rounded-xl border border-black/15 bg-card px-3.5 py-2 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                    />
                    {addressErrors.street ? (
                      <p className="mt-1 text-xs text-red-700">{addressErrors.street}</p>
                    ) : null}
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="addr-landmark" className="block text-xs font-semibold text-ink">
                      Landmark (Optional)
                    </label>
                    <input
                      id="addr-landmark"
                      type="text"
                      value={newAddress.landmark}
                      onChange={updateAddressField('landmark')}
                      placeholder="Near Metro Station"
                      className="mt-1 w-full rounded-xl border border-black/15 bg-card px-3.5 py-2 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="addr-city" className="block text-xs font-semibold text-ink">
                      City
                    </label>
                    <input
                      id="addr-city"
                      type="text"
                      value={newAddress.city}
                      onChange={updateAddressField('city')}
                      placeholder="Bengaluru"
                      className="mt-1 w-full rounded-xl border border-black/15 bg-card px-3.5 py-2 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                    />
                    {addressErrors.city ? (
                      <p className="mt-1 text-xs text-red-700">{addressErrors.city}</p>
                    ) : null}
                  </div>

                  <div>
                    <label htmlFor="addr-state" className="block text-xs font-semibold text-ink">
                      State
                    </label>
                    <input
                      id="addr-state"
                      type="text"
                      value={newAddress.state}
                      onChange={updateAddressField('state')}
                      placeholder="Karnataka"
                      className="mt-1 w-full rounded-xl border border-black/15 bg-card px-3.5 py-2 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                    />
                    {addressErrors.state ? (
                      <p className="mt-1 text-xs text-red-700">{addressErrors.state}</p>
                    ) : null}
                  </div>

                  <div>
                    <label htmlFor="addr-pin" className="block text-xs font-semibold text-ink">
                      PIN Code
                    </label>
                    <input
                      id="addr-pin"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={newAddress.pinCode}
                      onChange={updateAddressField('pinCode')}
                      placeholder="560038"
                      className="mt-1 w-full rounded-xl border border-black/15 bg-card px-3.5 py-2 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                    />
                    {addressErrors.pinCode ? (
                      <p className="mt-1 text-xs text-red-700">{addressErrors.pinCode}</p>
                    ) : null}
                  </div>
                </div>
              )}
            </div>

            {/* C. Payment Method */}
            <div className="card-surface rounded-2xl bg-white p-5 sm:p-6">
              <h2 className="font-display text-xl font-bold text-ink">Payment Method</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label
                  className={cx(
                    'flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors',
                    paymentMethod === 'cod'
                      ? 'border-brand bg-brand/[0.04]'
                      : 'border-black/10 bg-card hover:border-brand/40'
                  )}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="h-4 w-4 text-brand focus:ring-brand/30"
                  />
                  <Banknote className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-ink">Cash on Delivery (COD)</p>
                    <p className="text-xs text-ink-muted">Pay when your food arrives</p>
                  </div>
                </label>

                <label
                  className={cx(
                    'flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors',
                    paymentMethod === 'razorpay'
                      ? 'border-brand bg-brand/[0.04]'
                      : 'border-black/10 bg-card hover:border-brand/40'
                  )}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="razorpay"
                    checked={paymentMethod === 'razorpay'}
                    onChange={() => setPaymentMethod('razorpay')}
                    className="h-4 w-4 text-brand focus:ring-brand/30"
                  />
                  <CreditCard className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-ink">Online Payment (Razorpay)</p>
                    <p className="text-xs text-ink-muted">UPI, Cards, Netbanking</p>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* B. Order Summary + D. Place Order */}
          <aside className="card-surface h-fit min-w-0 rounded-2xl bg-white p-4 sm:p-6">
            <h2 className="font-display text-xl font-bold text-ink">Order Summary</h2>

            <ul className="mt-4 divide-y divide-black/[0.06]">
              {cartItems.map((item) => {
                const unitPrice = item.unitPrice ?? item.price ?? 0;
                return (
                  <li
                    key={item.cartKey ?? item.dishId ?? item.id}
                    className="flex items-center gap-3 py-3"
                  >
                    <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg">
                      <SafeImage
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{item.name}</p>
                      <p className="text-xs text-ink-muted">
                        {item.quantity} × ₹{unitPrice}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-bold text-ink">
                      ₹{unitPrice * item.quantity}
                    </p>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 space-y-2 border-t border-black/[0.06] pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-muted">Cart Subtotal</span>
                <span className="font-medium text-ink">₹{pricing.subtotal}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Delivery Fee</span>
                <span className="font-medium text-ink">
                  {pricing.deliveryFee === 0 ? 'Free' : `₹${pricing.deliveryFee}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Taxes (5% GST)</span>
                <span className="font-medium text-ink">₹{pricing.taxAmount}</span>
              </div>
              <div className="flex justify-between border-t border-black/[0.06] pt-3 text-base">
                <span className="font-bold text-ink">Total Payable</span>
                <span data-testid="checkout-total" className="text-lg font-bold text-brand">
                  ₹{pricing.total}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-brand px-6 py-3.5 text-sm font-semibold text-cream shadow-lg shadow-brand/25 transition-all duration-200 hover:bg-brand/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              )}
              {submitting ? 'Placing Order...' : `Place Order — ₹${pricing.total}`}
            </button>
          </aside>
        </form>
      </Container>
    </section>
  );
}

export default CheckoutPage;

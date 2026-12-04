import { useState } from 'react';
import { Eye, EyeOff, Info, Loader2 } from 'lucide-react';
import { Link, useLocation, useNavigate, useOutletContext } from 'react-router-dom';

import { Container } from '../../components/ui/Container.jsx';
import { ROLES, ROUTES } from '../../constants/index.js';
import { extractApiErrorMessage } from '../../features/auth/api/authApi.js';
import { useAuth } from '../../features/auth/context/AuthContext.jsx';
import {
  clearPendingCartItem,
  getPendingCartItem,
} from '../../features/auth/utils/pendingCart.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const outletContext = useOutletContext() || {};
  const addToCart = outletContext.addToCart;

  const fromPath = location.state?.from?.pathname || '';
  const portalParam = new URLSearchParams(location.search).get('portal');
  const portal =
    location.state?.portal ||
    portalParam ||
    (fromPath.startsWith('/rider') ? 'rider' : fromPath.startsWith('/admin') ? 'admin' : '');

  const pendingItem = getPendingCartItem();
  const promptMessage =
    location.state?.message ||
    (portal === 'rider'
      ? 'Log in as a Rider to access your delivery dashboard.'
      : portal === 'admin'
        ? 'Log in as Restaurant Admin to access the Admin Portal.'
        : pendingItem
          ? 'Create an account or log in to add items to your cart.'
          : '');

  const subtitle =
    portal === 'rider'
      ? 'Log in as a Rider to view assigned orders and update delivery status.'
      : portal === 'admin'
        ? 'Log in as a Restaurant Admin to manage orders, menu, and riders.'
        : 'Log in to access your saved cart and order your favorites.';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = {};
    if (!EMAIL_REGEX.test(email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!password) {
      errors.password = 'Password is required.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setServerError('');

    try {
      const loggedInUser = await login({
        email: email.trim(),
        password,
        rememberMe,
      });

      const pending = getPendingCartItem();
      if (pending && addToCart) {
        await addToCart(
          { id: pending.dishId, name: pending.dishName },
          pending.quantity,
          pending.customizations,
          { forceAuthenticated: true }
        );
        clearPendingCartItem();
        navigate(ROUTES.CART, { replace: true });
        return;
      }

      const targetRoute =
        loggedInUser?.role === ROLES.ADMIN
          ? ROUTES.ADMIN
          : loggedInUser?.role === ROLES.RIDER
            ? ROUTES.RIDER
            : ROUTES.HOME;
      navigate(targetRoute, {
        replace: true,
      });
    } catch (error) {
      setServerError(extractApiErrorMessage(error, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-leaf-edge bg-cream py-10 sm:py-14">
      <Container>
        <div className="mx-auto max-w-md">
          <div className="card-surface rounded-2xl bg-white p-6 sm:p-8">
            {/* Branding */}
            <div className="flex flex-col items-center text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand text-cream">
                <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
                  <path
                    d="M12 2c-1.2 2.4-2 4.8-2 7a4 4 0 0 0 8 0c0-2.2-.8-4.6-2-7"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M6 21c1.5-3 3.5-5 6-5s4.5 2 6 5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span className="mt-2 font-display text-lg font-bold text-brand">Urban Bites</span>
              <h1 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
                Welcome Back
              </h1>
              <p className="mt-1.5 text-sm text-ink-muted">{subtitle}</p>
              {!portal ? (
                <p className="mt-1 text-xs text-ink-muted/85">
                  Customer, Restaurant Admin, and Delivery Rider accounts can sign in here.
                </p>
              ) : null}
            </div>

            {promptMessage ? (
              <div
                role="status"
                className="mt-5 flex items-start gap-2.5 rounded-2xl border border-gold/40 bg-card px-4 py-3 text-xs font-medium text-ink sm:text-sm"
              >
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                <p>{promptMessage}</p>
              </div>
            ) : null}

            {serverError ? (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 sm:text-sm"
              >
                {serverError}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-ink sm:text-sm">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
                    if (serverError) setServerError('');
                  }}
                  placeholder="you@example.com"
                  aria-invalid={Boolean(fieldErrors.email)}
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-card px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
                {fieldErrors.email ? (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.email}</p>
                ) : null}
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="login-password" className="block text-xs font-semibold text-ink sm:text-sm">
                    Password
                  </label>
                  <Link
                    to={ROUTES.FORGOT_PASSWORD}
                    className="text-xs font-semibold text-brand hover:underline"
                  >
                    Forgot Password?
                  </Link>
                </div>
                <div className="relative mt-1.5">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                      if (serverError) setServerError('');
                    }}
                    placeholder="Enter your password"
                    aria-invalid={Boolean(fieldErrors.password)}
                    className="w-full rounded-xl border border-black/15 bg-card py-2.5 pl-4 pr-11 text-sm text-ink placeholder:text-ink-muted/60 focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-muted hover:text-ink"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.password ? (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.password}</p>
                ) : null}
              </div>

              <label className="flex items-center gap-2 text-xs text-ink-muted sm:text-sm">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-black/20 text-brand focus:ring-brand/30"
                />
                <span>Remember me on this device</span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-cream shadow-lg shadow-brand/25 transition-all duration-200 hover:bg-brand/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                Login
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-ink-muted sm:text-sm">
              Don&apos;t have an account?{' '}
              <Link
                to={ROUTES.SIGNUP}
                state={location.state}
                className="font-semibold text-brand hover:underline"
              >
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}

export default LoginPage;

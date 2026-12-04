import { useState } from 'react';
import { Eye, EyeOff, Info, Loader2 } from 'lucide-react';
import { Link, useLocation, useNavigate, useOutletContext } from 'react-router-dom';

import { Container } from '../../components/ui/Container.jsx';
import { ROUTES } from '../../constants/index.js';
import { extractApiErrorMessage } from '../../features/auth/api/authApi.js';
import { useAuth } from '../../features/auth/context/AuthContext.jsx';
import {
  clearPendingCartItem,
  getPendingCartItem,
} from '../../features/auth/utils/pendingCart.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_DIGITS_REGEX = /^\d{10,15}$/;

function validateSignUp(values) {
  const errors = {};
  if (!values.fullName.trim() || values.fullName.trim().length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  }
  if (!EMAIL_REGEX.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  const phoneDigits = values.phone.replace(/[\s\-()+]/g, '');
  if (!PHONE_DIGITS_REGEX.test(phoneDigits)) {
    errors.phone = 'Please enter a valid 10 to 15 digit phone number.';
  }
  if (
    values.password.length < 8 ||
    !/[a-zA-Z]/.test(values.password) ||
    !/\d/.test(values.password)
  ) {
    errors.password = 'Password must be at least 8 characters and include a letter and a number.';
  }
  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

export function SignUpPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signup } = useAuth();
  const outletContext = useOutletContext() || {};
  const addToCart = outletContext.addToCart;

  const pendingItem = getPendingCartItem();
  const promptMessage =
    location.state?.message ||
    (pendingItem ? 'Create an account or log in to add items to your cart.' : '');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const updateField = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (serverError) setServerError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validateSignUp(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setServerError('');

    try {
      await signup({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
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

      navigate(ROUTES.HOME, { replace: true });
    } catch (error) {
      setServerError(extractApiErrorMessage(error, 'Unable to create your account.'));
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
                Create Your Account
              </h1>
              <p className="mt-1.5 text-sm text-ink-muted">
                Join Urban Bites to save your cart and order freshly prepared meals.
              </p>
            </div>

            {promptMessage ? (
              <div
                role="status"
                className="mt-5 flex items-start gap-2.5 rounded-2xl border border-gold/40 bg-card px-4 py-3 text-xs font-medium text-ink sm:text-sm"
              >
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <p>{promptMessage}</p>
                  <Link
                    to={ROUTES.LOGIN}
                    state={location.state}
                    className="mt-1 inline-block font-semibold text-brand underline-offset-2 hover:underline"
                  >
                    Already registered? Log in instead
                  </Link>
                </div>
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
                <label htmlFor="signup-name" className="block text-xs font-semibold text-ink sm:text-sm">
                  Full Name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  value={form.fullName}
                  onChange={updateField('fullName')}
                  placeholder="Aarav Sharma"
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-card px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
                {fieldErrors.fullName ? (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.fullName}</p>
                ) : null}
              </div>

              <div>
                <label htmlFor="signup-email" className="block text-xs font-semibold text-ink sm:text-sm">
                  Email Address
                </label>
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={updateField('email')}
                  placeholder="you@example.com"
                  aria-invalid={Boolean(fieldErrors.email)}
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-card px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
                {fieldErrors.email ? (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.email}</p>
                ) : null}
              </div>

              <div>
                <label htmlFor="signup-phone" className="block text-xs font-semibold text-ink sm:text-sm">
                  Phone Number
                </label>
                <input
                  id="signup-phone"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={updateField('phone')}
                  placeholder="+91 98765 43210"
                  aria-invalid={Boolean(fieldErrors.phone)}
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-card px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
                {fieldErrors.phone ? (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.phone}</p>
                ) : null}
              </div>

              <div>
                <label htmlFor="signup-password" className="block text-xs font-semibold text-ink sm:text-sm">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={updateField('password')}
                    placeholder="At least 8 characters"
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

              <div>
                <label htmlFor="signup-confirm" className="block text-xs font-semibold text-ink sm:text-sm">
                  Confirm Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="signup-confirm"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={form.confirmPassword}
                    onChange={updateField('confirmPassword')}
                    placeholder="Re-enter your password"
                    aria-invalid={Boolean(fieldErrors.confirmPassword)}
                    className="w-full rounded-xl border border-black/15 bg-card py-2.5 pl-4 pr-11 text-sm text-ink placeholder:text-ink-muted/60 focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-muted hover:text-ink"
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.confirmPassword ? (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.confirmPassword}</p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-cream shadow-lg shadow-brand/25 transition-all duration-200 hover:bg-brand/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                Create Account
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-ink-muted sm:text-sm">
              Already have an account?{' '}
              <Link
                to={ROUTES.LOGIN}
                state={location.state}
                className="font-semibold text-brand hover:underline"
              >
                Login
              </Link>
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}

export default SignUpPage;

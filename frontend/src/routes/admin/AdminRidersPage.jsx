import { useCallback, useEffect, useState } from 'react';
import { Bike, CheckCircle2, Loader2, Plus, X } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';

import {
  createAdminRiderRequest,
  fetchAdminRidersRequest,
} from '../../features/admin/api/adminApi.js';
import { extractApiErrorMessage } from '../../features/auth/api/authApi.js';
import { cx } from '../../lib/cx.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_DIGITS_REGEX = /^\d{10,15}$/;

const EMPTY_RIDER_FORM = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
};

export function AdminRidersPage() {
  const { liveEventTick = 0 } = useOutletContext() || {};
  const [riders, setRiders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_RIDER_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadRiders = useCallback(async () => {
    try {
      const data = await fetchAdminRidersRequest();
      setRiders(data.riders ?? []);
      setError('');
    } catch {
      setError('Unable to load rider accounts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRiders();
  }, [loadRiders, liveEventTick]);

  const openModal = () => {
    setForm(EMPTY_RIDER_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const handleCreateRider = async (event) => {
    event.preventDefault();
    setFormError('');

    const fullName = form.fullName.trim();
    const email = form.email.trim();
    const phoneDigits = form.phone.replace(/[\s\-()+]/g, '');

    if (fullName.length < 2) {
      setFormError('Full name must be at least 2 characters.');
      return;
    }
    if (!EMAIL_REGEX.test(email)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (!PHONE_DIGITS_REGEX.test(phoneDigits)) {
      setFormError('Please enter a valid 10 to 15 digit phone number.');
      return;
    }
    if (form.password.length < 8) {
      setFormError('Password must be at least 8 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createAdminRiderRequest({
        fullName,
        email,
        phone: phoneDigits,
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      setModalOpen(false);
      setSuccessMsg(`Rider account created for ${res.rider?.fullName || fullName}.`);
      await loadRiders();
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Unable to create rider account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">Rider Management</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Create delivery staff accounts and monitor real-time rider availability.
          </p>
        </div>

        <button
          type="button"
          onClick={openModal}
          className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-cream shadow-md shadow-brand/20 transition-colors hover:bg-brand/90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create Rider Account
        </button>
      </div>

      {successMsg ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {successMsg}
          </span>
          <button
            type="button"
            onClick={() => setSuccessMsg('')}
            aria-label="Dismiss success message"
            className="text-emerald-700 hover:text-emerald-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </div>
      ) : null}

      <div className="card-surface overflow-hidden rounded-2xl bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-ink-muted">Loading rider accounts...</div>
        ) : riders.length === 0 ? (
          <div className="p-10 text-center">
            <Bike className="mx-auto h-8 w-8 text-ink-muted/60" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-ink">No riders registered yet</p>
            <p className="mt-1 text-xs text-ink-muted">
              Click &ldquo;Create Rider Account&rdquo; to add your first delivery staff member.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/[0.06] bg-cream/60 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-5 py-3.5">Full Name</th>
                  <th className="px-5 py-3.5">Email Address</th>
                  <th className="px-5 py-3.5">Phone Number</th>
                  <th className="px-5 py-3.5">Availability Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {riders.map((rider) => {
                  const available = rider.isAvailable !== false;
                  return (
                    <tr key={rider._id} className="hover:bg-cream/30">
                      <td className="px-5 py-3.5 font-semibold text-ink">{rider.fullName}</td>
                      <td className="px-5 py-3.5 text-ink-muted">{rider.email}</td>
                      <td className="px-5 py-3.5 text-ink">{rider.phone}</td>
                      <td className="px-5 py-3.5">
                        <span
                          className={cx(
                            'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold',
                            available
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'bg-amber-50 text-amber-800'
                          )}
                        >
                          <span
                            className={cx(
                              'h-2 w-2 rounded-full',
                              available ? 'bg-emerald-600' : 'bg-amber-600'
                            )}
                          />
                          {available
                            ? 'Available'
                            : `Busy (${rider.activeOrder?.orderNumber || 'Active Delivery'})`}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-rider-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
              <h2 id="create-rider-title" className="font-display text-2xl font-bold text-ink">
                Create Rider Account
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-full p-1.5 text-ink-muted hover:bg-cream"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRider} className="mt-4 space-y-4">
              {formError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
                >
                  {formError}
                </div>
              ) : null}

              <div>
                <label htmlFor="rider-full-name" className="block text-xs font-semibold text-ink">
                  Full Name *
                </label>
                <input
                  id="rider-full-name"
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                  placeholder="e.g. Vikram Singh"
                  className="mt-1 w-full rounded-xl border border-black/10 px-3.5 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <div>
                <label htmlFor="rider-email" className="block text-xs font-semibold text-ink">
                  Email Address *
                </label>
                <input
                  id="rider-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="rider@urbanbites.com"
                  className="mt-1 w-full rounded-xl border border-black/10 px-3.5 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <div>
                <label htmlFor="rider-phone" className="block text-xs font-semibold text-ink">
                  Phone Number *
                </label>
                <input
                  id="rider-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="9876543210"
                  className="mt-1 w-full rounded-xl border border-black/10 px-3.5 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <div>
                <label htmlFor="rider-password" className="block text-xs font-semibold text-ink">
                  Password *
                </label>
                <input
                  id="rider-password"
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder="Minimum 8 characters"
                  className="mt-1 w-full rounded-xl border border-black/10 px-3.5 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <div>
                <label
                  htmlFor="rider-confirm-password"
                  className="block text-xs font-semibold text-ink"
                >
                  Confirm Password *
                </label>
                <input
                  id="rider-confirm-password"
                  type="password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                  placeholder="Re-enter password"
                  className="mt-1 w-full rounded-xl border border-black/10 px-3.5 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-black/[0.06] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full border border-black/10 px-5 py-2 text-sm font-semibold text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2 text-sm font-semibold text-cream hover:bg-brand/90 disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Create Rider
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default AdminRidersPage;

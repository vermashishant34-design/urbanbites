import { useCallback, useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';

import { fetchRiderHistoryRequest } from '../../features/rider/api/riderApi.js';
import { formatOrderDate } from '../../features/orders/utils/orderStatus.js';

export function RiderHistoryPage() {
  const { liveEventTick = 0 } = useOutletContext() || {};
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = useCallback(async () => {
    try {
      const data = await fetchRiderHistoryRequest({ page, limit: 15 });
      setOrders(data.orders ?? []);
      setPagination(data.pagination ?? { page: 1, totalPages: 1, total: 0 });
      setError('');
    } catch {
      setError('Unable to load delivery history.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory, liveEventTick]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink">Delivery History</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Completed deliveries assigned to your rider account.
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

      <div className="card-surface overflow-hidden rounded-2xl bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-ink-muted">Loading delivery history...</div>
        ) : orders.length === 0 ? (
          <div className="p-10 text-center">
            <History className="mx-auto h-8 w-8 text-ink-muted/60" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-ink">No completed deliveries yet</p>
            <p className="mt-1 text-xs text-ink-muted">
              Delivered orders will appear here once completed.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/[0.06] bg-cream/60 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-5 py-3.5">Order Number</th>
                  <th className="px-5 py-3.5">Customer Address</th>
                  <th className="px-5 py-3.5">Delivered At</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {orders.map((order) => (
                  <tr key={order._id} className="hover:bg-cream/30">
                    <td className="px-5 py-3.5 font-semibold text-ink">{order.orderNumber}</td>
                    <td className="px-5 py-3.5 text-ink-muted">
                      {order.shippingAddress?.houseNo}, {order.shippingAddress?.street},{' '}
                      {order.shippingAddress?.city}
                    </td>
                    <td className="px-5 py-3.5 text-ink-muted">
                      {formatOrderDate(order.deliveredAt || order.updatedAt)}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-ink">
                      ₹{order.pricing?.total ?? 0}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-semibold uppercase text-brand">
                      {order.paymentMethod} ({order.paymentStatus})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.totalPages > 1 ? (
          <div className="flex items-center justify-between border-t border-black/[0.06] px-5 py-3 text-xs text-ink-muted">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} deliveries)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-full border border-black/10 px-3 py-1 font-semibold text-ink disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                className="rounded-full border border-black/10 px-3 py-1 font-semibold text-ink disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default RiderHistoryPage;

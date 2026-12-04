import { Check, CircleDot, XCircle } from 'lucide-react';

import { ORDER_STATUS } from '../../../constants/index.js';
import { cx } from '../../../lib/cx.js';
import { formatOrderDate } from '../utils/orderStatus.js';

export const TRACKING_STAGES = Object.freeze([
  { key: ORDER_STATUS.PENDING, label: 'Order Placed' },
  { key: ORDER_STATUS.CONFIRMED, label: 'Order Confirmed' },
  { key: ORDER_STATUS.PREPARING, label: 'Preparing Your Food' },
  { key: ORDER_STATUS.READY_FOR_PICKUP, label: 'Ready for Pickup' },
  { key: ORDER_STATUS.OUT_FOR_DELIVERY, label: 'Out for Delivery' },
  { key: ORDER_STATUS.DELIVERED, label: 'Delivered' },
]);

/**
 * Step-by-step visual progress tracker aligned with backend ORDER_STATUS values.
 * Displays real transition timestamps from `statusHistory` when present and
 * handles `cancelled` orders separately.
 */
export function OrderProgressTracker({ order }) {
  const statusHistory = Array.isArray(order?.statusHistory) ? order.statusHistory : [];

  const getTimestampForStatus = (statusKey) => {
    const entry = statusHistory.find((item) => item.status === statusKey);
    return entry?.timestamp ? formatOrderDate(entry.timestamp) : null;
  };

  if (order?.status === ORDER_STATUS.CANCELLED) {
    const cancelledAt = getTimestampForStatus(ORDER_STATUS.CANCELLED);
    return (
      <div
        role="region"
        aria-label="Order progress"
        className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900"
      >
        <div className="flex items-center gap-3">
          <XCircle className="h-6 w-6 shrink-0 text-red-700" aria-hidden="true" />
          <div>
            <p className="text-base font-bold">Order Cancelled</p>
            <p className="mt-0.5 text-xs text-red-800 sm:text-sm">
              {cancelledAt
                ? `Cancelled on ${cancelledAt}`
                : 'This order was cancelled and is no longer active.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const currentIndex = TRACKING_STAGES.findIndex((s) => s.key === order?.status);
  const isDelivered = order?.status === ORDER_STATUS.DELIVERED;

  return (
    <ol
      aria-label="Order progress"
      className="grid gap-4 md:grid-cols-6 md:gap-2"
    >
      {TRACKING_STAGES.map((stage, idx) => {
        const isCompleted = isDelivered ? idx <= currentIndex : idx < currentIndex;
        const isCurrent = !isDelivered && idx === currentIndex;
        const stateLabel = isCompleted ? 'completed' : isCurrent ? 'current' : 'pending';
        const timestamp = getTimestampForStatus(stage.key);

        return (
          <li
            key={stage.key}
            data-stage={stage.key}
            data-state={stateLabel}
            className="relative flex items-start gap-3 md:flex-col md:items-center md:text-center"
          >
            {/* Connector line on desktop */}
            {idx < TRACKING_STAGES.length - 1 ? (
              <span
                aria-hidden="true"
                className={cx(
                  'hidden md:block md:absolute md:left-1/2 md:top-4 md:h-0.5 md:w-full',
                  isCompleted ? 'bg-brand' : 'bg-black/10'
                )}
              />
            ) : null}

            <span
              className={cx(
                'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors',
                isCompleted
                  ? 'bg-brand text-cream'
                  : isCurrent
                    ? 'bg-gold text-ink ring-4 ring-gold/25'
                    : 'bg-black/[0.07] text-ink-muted'
              )}
            >
              {isCompleted ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : isCurrent ? (
                <CircleDot className="h-4 w-4" aria-hidden="true" />
              ) : (
                idx + 1
              )}
            </span>

            <div className="min-w-0">
              <p
                className={cx(
                  'text-sm font-semibold md:text-xs',
                  isCompleted || isCurrent ? 'text-ink' : 'text-ink-muted'
                )}
              >
                {stage.label}
              </p>
              {timestamp ? (
                <p className="mt-0.5 text-[11px] text-ink-muted">{timestamp}</p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default OrderProgressTracker;

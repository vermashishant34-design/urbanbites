import { UtensilsCrossed } from 'lucide-react';

import { Button } from '../../../components/ui/Button.jsx';

/**
 * Friendly empty state shown when no menu items match the active search or filters.
 */
export function MenuEmptyState({ onReset }) {
  return (
    <div className="card-surface mx-auto mt-8 flex max-w-lg flex-col items-center rounded-2xl px-6 py-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand/10 text-brand">
        <UtensilsCrossed className="h-7 w-7" aria-hidden="true" />
      </span>
      <h2 className="mt-4 font-display text-2xl font-bold text-ink">No dishes found</h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
        We couldn&apos;t find any dishes matching your current search or filter selection. Try
        clearing your filters to explore the full menu.
      </p>
      <Button type="button" onClick={onReset} variant="primary" size="md" className="mt-6">
        Reset all filters
      </Button>
    </div>
  );
}

export default MenuEmptyState;

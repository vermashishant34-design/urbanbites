import { ArrowLeft, UtensilsCrossed } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '../../../components/ui/Button.jsx';
import { ROUTES } from '../../../constants/index.js';

/**
 * Not-found view displayed when `/food/:id` does not match any dish.
 */
export function FoodNotFound() {
  return (
    <div className="card-surface mx-auto my-8 flex max-w-lg flex-col items-center rounded-2xl px-6 py-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand/10 text-brand">
        <UtensilsCrossed className="h-7 w-7" aria-hidden="true" />
      </span>
      <h1 className="mt-4 font-display text-2xl font-bold text-ink sm:text-3xl">
        Dish not found
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
        We couldn&apos;t find the dish you&apos;re looking for. It may have been removed or the
        link might be incorrect.
      </p>
      <Button as={Link} to={ROUTES.MENU} variant="primary" size="md" className="mt-6">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Menu
      </Button>
    </div>
  );
}

export default FoodNotFound;

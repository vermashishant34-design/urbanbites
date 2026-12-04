import { Heart, Plus, Star } from 'lucide-react';
import { Link } from 'react-router-dom';

import { SafeImage } from '../../../components/ui/SafeImage.jsx';
import { cx } from '../../../lib/cx.js';

/**
 * Individual dish card for the Customer Menu grid.
 */
export function MenuDishCard({ dish, liked, onToggleLike, onAddToCart }) {
  const hasRating = typeof dish.rating === 'number';
  const isAvailable = dish.isAvailable !== false;
  const detailsPath = `/food/${dish.id}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_6px_20px_rgba(0,0,0,0.08)] ring-1 ring-black/[0.06] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(0,0,0,0.12)]">
      <div className="relative aspect-[4/3] overflow-hidden">
        <Link to={detailsPath} className="block h-full w-full" aria-label={`View ${dish.name} details`}>
          <SafeImage
            src={dish.image}
            alt={dish.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        {/* Veg / Non-Veg dietary badge */}
        <span
          title={dish.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
          aria-label={dish.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
          className="absolute left-3 top-3 flex h-6 w-6 items-center justify-center rounded-md bg-white/95 shadow-sm ring-1 ring-black/10"
        >
          <span
            className={cx(
              'flex h-3.5 w-3.5 items-center justify-center rounded-sm border',
              dish.isVeg ? 'border-emerald-700' : 'border-red-700'
            )}
          >
            <span
              className={cx(
                'h-2 w-2 rounded-full',
                dish.isVeg ? 'bg-emerald-700' : 'bg-red-700'
              )}
            />
          </span>
        </span>

        {/* Favorite toggle */}
        <button
          type="button"
          onClick={() => onToggleLike(dish.id)}
          aria-label={liked ? `Remove ${dish.name} from favorites` : `Add ${dish.name} to favorites`}
          aria-pressed={liked}
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/85 text-ink backdrop-blur transition-colors hover:bg-white sm:h-8 sm:w-8"
        >
          <Heart className={cx('h-4 w-4', liked ? 'fill-red-500 text-red-500' : 'text-ink/60')} />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3 sm:p-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-semibold leading-snug text-ink sm:text-base">
              <Link to={detailsPath} className="transition-colors hover:text-brand">
                {dish.name}
              </Link>
            </h3>
            {hasRating ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-card px-2 py-0.5 text-xs font-semibold text-ink ring-1 ring-black/[0.06]">
                <Star className="h-3 w-3 fill-gold text-gold" aria-hidden="true" />
                {dish.rating}
              </span>
            ) : null}
          </div>

          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-muted sm:text-[13px] 2xl:text-sm">
            {dish.description}
          </p>
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-black/[0.05] pt-3">
          <span className="text-sm font-bold text-ink sm:text-base lg:text-lg">
            ₹{dish.price}
          </span>
          <button
            type="button"
            disabled={!isAvailable}
            onClick={() => isAvailable && onAddToCart?.(dish)}
            className={cx(
              'flex min-h-[44px] items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 sm:min-h-9 sm:px-4 sm:text-sm',
              isAvailable
                ? 'bg-brand text-cream hover:bg-brand/90 active:scale-95'
                : 'cursor-not-allowed bg-black/10 text-ink-muted'
            )}
          >
            {isAvailable ? (
              <>
                Add
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            ) : (
              'Out of Stock'
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

export default MenuDishCard;

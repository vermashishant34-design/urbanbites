import { useState } from 'react';
import { Heart, Plus, Star } from 'lucide-react';

import { Container } from '../../../components/ui/Container.jsx';
import { SafeImage } from '../../../components/ui/SafeImage.jsx';
import { SectionHeading } from '../../../components/ui/SectionHeading.jsx';
import { cx } from '../../../lib/cx.js';
import { popularDishes } from '../data/homeContent.js';

/**
 * Popular dishes row: one large featured card plus three standard cards.
 * The "Add +" button increments the cart count (handled by the parent);
 * the heart toggles filled red.
 */
export function PopularDishes({ onAddToCart }) {
  const [liked, setLiked] = useState({});

  const toggleLike = (id) => setLiked((p) => ({ ...p, [id]: !p[id] }));

  return (
    <section id="popular-dishes" className="page-leaf-edge relative bg-cream py-8 sm:py-10 lg:py-14 xl:py-16">
      <Container>
        <SectionHeading
          eyebrow="Our Special Menu"
          title="Popular Dishes"
          accent="Dishes"
          align="center"
        />

        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:mt-8 lg:grid-cols-[2fr_1fr_1fr_1fr] lg:gap-6">
          {popularDishes.map((dish) =>
            dish.featured ? (
              <FeaturedCard
                key={dish.id}
                dish={dish}
                liked={!!liked[dish.id]}
                onLike={() => toggleLike(dish.id)}
                onAdd={() => onAddToCart?.(dish)}
              />
            ) : (
              <DishCard
                key={dish.id}
                dish={dish}
                liked={!!liked[dish.id]}
                onLike={() => toggleLike(dish.id)}
                onAdd={() => onAddToCart?.(dish)}
              />
            )
          )}
        </div>
      </Container>
    </section>
  );
}

function FeaturedCard({ dish, liked, onLike, onAdd }) {
  return (
    <article className="group relative col-span-2 min-h-0 overflow-hidden rounded-2xl shadow-[0_6px_20px_rgba(0,0,0,0.08)] ring-1 ring-black/[0.06] lg:col-span-1 lg:h-full">
      <div className="relative aspect-[16/9] lg:aspect-auto lg:h-full">
        <SafeImage
          src={dish.image}
          alt={dish.name}
          loading="lazy"
          tone="dark"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-gold px-3 py-1 text-[11px] font-bold text-ink sm:left-4 sm:top-4">
          <span aria-hidden="true">🔥</span>
          {dish.tag}
        </span>

        <button
          type="button"
          onClick={onLike}
          aria-label={liked ? 'Unlike dish' : 'Like dish'}
          aria-pressed={liked}
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-cream backdrop-blur transition-colors hover:bg-white/30 sm:right-4 sm:top-4"
        >
          <Heart
            className={cx('h-4 w-4', liked ? 'fill-red-500 text-red-500' : 'text-cream')}
          />
        </button>

        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-3 sm:p-5">
          <div className="text-cream">
            <h3 className="font-display text-lg font-bold sm:text-xl">{dish.name}</h3>
            <div className="mt-1 flex items-center gap-1.5 text-sm text-gold">
              <Star className="h-4 w-4 fill-gold" aria-hidden="true" />
              <span className="text-cream/70">{dish.rating}</span>
              <span className="ml-2 text-cream/50">({dish.reviews})</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-lg font-bold">₹{dish.price}</span>
              {dish.oldPrice ? (
                <span className="text-sm text-cream/40 line-through">₹{dish.oldPrice}</span>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={onAdd}
            className="flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-cream transition-transform active:scale-95 hover:bg-brand/90"
          >
            Add
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

function DishCard({ dish, liked, onLike, onAdd }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_6px_20px_rgba(0,0,0,0.08)] ring-1 ring-black/[0.06] transition-all duration-200 hover:-translate-y-1">
      <div className="relative aspect-[16/9] overflow-hidden lg:aspect-[4/3]">
        <SafeImage
          src={dish.image}
          alt={dish.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <button
          type="button"
          onClick={onLike}
          aria-label={liked ? 'Unlike dish' : 'Like dish'}
          aria-pressed={liked}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-ink backdrop-blur transition-colors hover:bg-white"
        >
          <Heart
            className={cx('h-4 w-4', liked ? 'fill-red-500 text-red-500' : 'text-ink/60')}
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-2.5 sm:p-3 lg:p-4">
        <div>
          <h3 className="truncate text-sm font-semibold text-ink sm:text-[15px] 2xl:text-base">{dish.name}</h3>
          <div className="mt-1 flex items-center gap-1 text-xs text-ink-muted sm:text-[13px] 2xl:text-sm">
            <Star className="h-3.5 w-3.5 fill-gold text-gold" aria-hidden="true" />
            <span>{dish.rating}</span>
            <span>({dish.reviews})</span>
          </div>
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-1 sm:mt-3 lg:mt-4">
          <span className="text-sm font-bold text-ink sm:text-base lg:text-lg">₹{dish.price}</span>
          <button
            type="button"
            onClick={onAdd}
            className="flex min-h-9 items-center gap-1 rounded-full bg-brand px-3 py-1.5 text-xs font-semibold text-cream transition-transform active:scale-95 hover:bg-brand/90 sm:px-3.5 lg:px-4 lg:text-sm"
          >
            Add
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

export default PopularDishes;

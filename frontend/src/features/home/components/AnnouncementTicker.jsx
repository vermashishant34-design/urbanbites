import { useState } from 'react';
import { ChevronLeft, ChevronRight, Flame, Star, Bike } from 'lucide-react';

import { Container } from '../../../components/ui/Container.jsx';
import { promoItems } from '../data/homeContent.js';

const ICONS = { flame: Flame, star: Star, scooter: Bike };

/**
 * Full-width promo strip on deep forest green. Three announcements separated
 * by thin vertical dividers. On small screens the list auto-scrolls as a
 * marquee; the chevrons scroll it manually.
 */
export function PromoTicker() {
  const [offset, setOffset] = useState(0);
  const orderedItems = [...promoItems.slice(offset), ...promoItems.slice(0, offset)];

  return (
    <section
      aria-label="Promotions"
      className="relative w-full overflow-hidden bg-forest py-2 text-cream md:py-2.5"
    >
      <Container className="flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => setOffset((value) => (value + promoItems.length - 1) % promoItems.length)}
          aria-label="Scroll promotions left"
          className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full text-cream/70 transition-colors hover:text-cream md:flex"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="relative flex-1 overflow-hidden">
          <ul className="flex w-max animate-marquee items-center md:mx-auto md:w-max md:animate-none">
            {[...orderedItems, ...orderedItems].map((item, index) => {
              const Icon = ICONS[item.icon] || Star;
              const duplicate = index >= orderedItems.length;
              return (
                <li
                  key={`${index}-${item.id}`}
                  aria-hidden={duplicate ? 'true' : undefined}
                  className={`flex items-center gap-2 whitespace-nowrap px-6 text-sm font-semibold 2xl:text-[15px] ${duplicate ? 'md:hidden' : ''}`}
                >
                  <Icon
                    className={
                      item.icon === 'flame'
                        ? 'h-4 w-4 text-orange-400'
                        : item.icon === 'star'
                          ? 'h-4 w-4 text-gold'
                          : 'h-4 w-4 text-yellow-300'
                    }
                    aria-hidden="true"
                  />
                  {item.text}
                  <span className="ml-6 hidden h-4 w-px bg-cream/30 md:inline-block" />
                </li>
              );
            })}
          </ul>
        </div>

        <button
          type="button"
          onClick={() => setOffset((value) => (value + 1) % promoItems.length)}
          aria-label="Scroll promotions right"
          className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full text-cream/70 transition-colors hover:text-cream md:flex"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </Container>
    </section>
  );
}

export default PromoTicker;

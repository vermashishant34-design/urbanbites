import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Container } from '../../../components/ui/Container.jsx';
import { SafeImage } from '../../../components/ui/SafeImage.jsx';
import { SectionHeading } from '../../../components/ui/SectionHeading.jsx';
import { categories } from '../data/homeContent.js';

/**
 * Horizontal carousel of category cards on smaller screens, stretching into a
 * 6-column full-width grid on lg+ with edge arrow buttons.
 */
export function FoodCategories() {
  const scroller = useRef(null);
  const [offset, setOffset] = useState(0);

  const orderedCategories = [
    ...categories.slice(offset),
    ...categories.slice(0, offset),
  ];

  const scroll = (dir) => {
    const el = scroller.current;
    if (el && el.scrollWidth > el.clientWidth + 4) {
      el.scrollBy({ left: dir * 280, behavior: 'smooth' });
      return;
    }
    setOffset((prev) => (prev + dir + categories.length) % categories.length);
  };

  return (
    <section id="categories" className="page-leaf-edge relative bg-cream py-8 sm:py-10 lg:py-14 xl:py-16">
      <Container className="relative">
        <SectionHeading
          eyebrow="Browse Our Menu"
          title="Popular Categories"
          align="center"
        />

        <div className="relative mt-6 lg:mt-8">
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label="Previous categories"
            className="absolute left-0 top-1/2 z-10 hidden h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-white text-ink shadow-md transition-colors hover:bg-cream sm:flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div
            ref={scroller}
            className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-1 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-6 lg:gap-5 lg:overflow-visible lg:pb-0"
          >
            {orderedCategories.map((cat) => (
              <article
                key={cat.id}
                className="group flex w-[135px] shrink-0 snap-start flex-col items-center rounded-2xl bg-white p-2.5 shadow-[0_6px_20px_rgba(0,0,0,0.08)] ring-1 ring-black/[0.06] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(0,0,0,0.12)] lg:w-auto lg:p-3"
              >
                <div className="aspect-[4/3] w-full overflow-hidden rounded-xl">
                  <SafeImage
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <span className="mt-2.5 text-sm font-medium text-ink transition-colors group-hover:text-brand 2xl:text-[15px]">
                  {cat.name}
                </span>
              </article>
            ))}
          </div>

          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label="Next categories"
            className="absolute right-0 top-1/2 z-10 hidden h-10 w-10 translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-white text-ink shadow-md transition-colors hover:bg-cream sm:flex"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </Container>
    </section>
  );
}

export default FoodCategories;

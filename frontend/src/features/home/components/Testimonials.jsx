import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';

import { Container } from '../../../components/ui/Container.jsx';
import { SafeImage } from '../../../components/ui/SafeImage.jsx';
import { SectionHeading } from '../../../components/ui/SectionHeading.jsx';
import { testimonials } from '../data/homeContent.js';

const TOTAL_STARS = 5;
const DOT_COUNT = 4;

/**
 * Horizontal testimonials carousel on smaller screens, stretching into a
 * 3-column full-width grid on lg+ with edge arrows and 4 pagination dots.
 */
export function Testimonials() {
  const scroller = useRef(null);
  const [activeDot, setActiveDot] = useState(0);

  const orderedTestimonials = [
    ...testimonials.slice(activeDot % testimonials.length),
    ...testimonials.slice(0, activeDot % testimonials.length),
  ];

  const scroll = (dir) => {
    const el = scroller.current;
    if (el && el.scrollWidth > el.clientWidth + 4) {
      el.scrollBy({ left: dir * 360, behavior: 'smooth' });
    }
    setActiveDot((prev) => (prev + dir + DOT_COUNT) % DOT_COUNT);
  };

  return (
    <section id="testimonials" className="page-leaf-edge relative bg-cream py-8 sm:py-10 lg:py-14 xl:py-16">
      <Container>
        <SectionHeading
          eyebrow="What Our Customers Say"
          title="Happy Customers"
          accent="Customers"
          align="center"
        />

        <div className="relative mt-6 lg:mt-8">
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label="Previous testimonials"
            className="absolute left-0 top-1/2 z-10 hidden h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-white text-ink shadow-md transition-colors hover:bg-cream lg:flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div
            ref={scroller}
            className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-3 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible lg:pb-0"
          >
            {orderedTestimonials.map((t) => (
              <article
                key={t.id}
                className="flex w-full shrink-0 snap-start items-start gap-4 rounded-2xl bg-white p-4 shadow-[0_6px_20px_rgba(0,0,0,0.08)] ring-1 ring-black/[0.06] sm:w-[calc(50%-10px)] sm:p-5 lg:w-auto lg:p-6"
              >
                <SafeImage
                  src={t.image}
                  alt={t.name}
                  loading="lazy"
                  className="h-12 w-12 shrink-0 rounded-full object-cover lg:h-14 lg:w-14"
                />
                <div className="min-w-0">
                  <p className="text-sm leading-relaxed text-ink/80 2xl:text-[15px]">"{t.quote}"</p>
                  <p className="mt-2 text-sm font-bold text-ink 2xl:text-[15px]">{t.name}</p>
                  <div className="mt-1 flex gap-0.5" role="img" aria-label={`${t.rating} out of ${TOTAL_STARS} stars`}>
                    {Array.from({ length: TOTAL_STARS }, (_, i) => (
                      <Star
                        key={i}
                        className={i < t.rating ? 'h-3.5 w-3.5 fill-gold text-gold' : 'h-3.5 w-3.5 text-black/15'}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>

          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label="Next testimonials"
            className="absolute right-0 top-1/2 z-10 hidden h-10 w-10 translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-white text-ink shadow-md transition-colors hover:bg-cream lg:flex"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex justify-center gap-2">
          {Array.from({ length: DOT_COUNT }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActiveDot(i)}
              aria-label={`Testimonial page ${i + 1}`}
              aria-current={i === activeDot}
              className={`h-2.5 rounded-full transition-all ${
                i === activeDot ? 'w-6 bg-brand' : 'w-2.5 bg-black/15 hover:bg-black/30'
              }`}
            />
          ))}
        </div>
      </Container>
    </section>
  );
}

export default Testimonials;

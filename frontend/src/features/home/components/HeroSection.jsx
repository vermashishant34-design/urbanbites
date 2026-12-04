import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Leaf } from 'lucide-react';
import { useReducedMotion } from 'motion/react';

import { Button } from '../../../components/ui/Button.jsx';
import { Container } from '../../../components/ui/Container.jsx';
import { SafeImage } from '../../../components/ui/SafeImage.jsx';
import { cx } from '../../../lib/cx.js';
import { heroSlides } from '../data/homeContent.js';

const AUTOPLAY_MS = 5000;

/**
 * Full-bleed cinematic hero carousel. Measures the sticky navbar and promo
 * ticker heights into `--nav-h` and `--ticker-h` so the hero + ticker fill
 * the first viewport cleanly, with a scaled background food photo on the right
 * and readable left-aligned typography over a directional dark scrim.
 */
export function HeroSection() {
  const [index, setIndex] = useState(0);
  const timer = useRef(null);
  const reduceMotion = useReducedMotion();

  const goTo = useCallback((next) => {
    setIndex((next + heroSlides.length) % heroSlides.length);
  }, []);
  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const syncChromeHeights = () => {
      const nav = document.querySelector('header');
      const ticker = document.querySelector('section[aria-label="Promotions"]');
      if (nav) {
        const navHeight = Math.round(nav.getBoundingClientRect().height);
        if (navHeight > 0) root.style.setProperty('--nav-h', `${navHeight}px`);
      }
      if (ticker) {
        const tickerHeight = Math.round(ticker.getBoundingClientRect().height);
        if (tickerHeight > 0) root.style.setProperty('--ticker-h', `${tickerHeight}px`);
      }
    };

    syncChromeHeights();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', syncChromeHeights);
      return () => window.removeEventListener('resize', syncChromeHeights);
    }

    const observer = new ResizeObserver(syncChromeHeights);
    const nav = document.querySelector('header');
    const ticker = document.querySelector('section[aria-label="Promotions"]');
    if (nav) observer.observe(nav);
    if (ticker) observer.observe(ticker);
    window.addEventListener('resize', syncChromeHeights);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', syncChromeHeights);
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) return undefined;

    const updateTimer = () => {
      window.clearInterval(timer.current);
      if (!document.hidden) {
        timer.current = window.setInterval(() => {
          setIndex((i) => (i + 1) % heroSlides.length);
        }, AUTOPLAY_MS);
      }
    };

    updateTimer();
    document.addEventListener('visibilitychange', updateTimer);
    return () => {
      window.clearInterval(timer.current);
      document.removeEventListener('visibilitychange', updateTimer);
    };
  }, [reduceMotion]);

  const slide = heroSlides[index];

  return (
    <section
      aria-label="Featured dishes"
      className="hero-viewport relative isolate flex w-full items-center overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #0D0D0D 0%, #1B130E 100%)',
      }}
    >
      {/* Full-bleed background photograph with scale & Ken Burns zoom */}
      <div
        key={slide.id}
        className={cx(
          'hero-bg-layer pointer-events-none absolute inset-0 h-full w-full',
          !reduceMotion && 'hero-bg-animate'
        )}
      >
        <SafeImage
          src={slide.image}
          alt={slide.imageAlt}
          fetchpriority={index === 0 ? 'high' : undefined}
          loading={index === 0 ? undefined : 'lazy'}
          decoding="async"
          tone="dark"
          className="hero-bg-img h-full w-full"
        />
      </div>

      {/* Directional readability scrim + bottom vignette (above image, below text) */}
      <div className="hero-scrim pointer-events-none absolute inset-0 z-[1]" aria-hidden="true" />

      {/* Subtle floating decorations on the right half only */}
      <span
        className="pointer-events-none absolute left-[54%] top-[14%] z-[2] hidden h-7 w-7 animate-float-slow rounded-full bg-brand/45 blur-[2px] md:block"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute right-[8%] top-[12%] z-[2] hidden h-5 w-5 animate-float-slower rounded-full bg-gold/55 blur-[1px] md:block"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute bottom-[16%] left-[58%] z-[2] hidden h-4 w-4 animate-float-slow rounded-full bg-red-500/55 blur-[1px] md:block"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute bottom-[12%] right-[10%] z-[2] hidden h-4 w-4 animate-float-slower rounded-full bg-brand/50 blur-[1px] md:block"
        aria-hidden="true"
      />

      {/* Left-aligned text & slider controls inside shared container */}
      <Container className="relative z-10 w-full py-10 md:py-0">
        <div className="max-w-xl lg:max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-cream/10 px-3.5 py-1.5 text-xs font-medium text-cream backdrop-blur 2xl:text-[13px]">
            <Leaf className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            {slide.badge}
          </span>

          <h1 className="mt-4 font-display text-[32px] font-bold leading-[1.12] text-cream sm:text-5xl md:text-[clamp(40px,4vw,68px)] md:leading-[1.06]">
            {slide.title.map((word, i) => (
              <Fragment key={i}>
                {i > 0 ? ' ' : null}
                {i === slide.titleItalic ? (
                  <em className="font-semibold italic text-gold">{word.trim()}</em>
                ) : (
                  <span>{word.trim()}</span>
                )}
              </Fragment>
            ))}
          </h1>

          <p className="mt-3 max-w-md text-sm leading-relaxed text-cream/85 sm:mt-4 sm:text-base 2xl:text-[17px]">
            {slide.description}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-6 sm:gap-4">
            <Button as="a" href={slide.cta.href} variant="primary" size="lg">
              {slide.cta.label}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button as="a" href={slide.secondaryCta.href} variant="outline-gold" size="lg">
              {slide.secondaryCta.label}
            </Button>
          </div>

          {/* Carousel controls */}
          <div className="mt-6 flex items-center gap-4">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous slide"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-cream/30 text-cream transition-colors hover:bg-cream/10"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2">
              {heroSlides.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Go to slide ${i + 1}`}
                  aria-current={i === index}
                  className={cx(
                    'h-2 rounded-full transition-all',
                    i === index ? 'w-6 bg-brand' : 'w-2 bg-cream/40 hover:bg-cream/60'
                  )}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={next}
              aria-label="Next slide"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-cream/30 text-cream transition-colors hover:bg-cream/10"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Container>
    </section>
  );
}

export default HeroSection;

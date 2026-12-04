import { Bike, ChefHat, Headphones, ShieldCheck } from 'lucide-react';

import { Container } from '../../../components/ui/Container.jsx';
import { cx } from '../../../lib/cx.js';
import { whyChoose } from '../data/homeContent.js';

const ICONS = {
  chefHat: ChefHat,
  bike: Bike,
  shieldCheck: ShieldCheck,
  headphones: Headphones,
};

/**
 * Four-icon value-prop strip: ChefHat, Bike, ShieldCheck, Headphones
 * Four columns separated by thin vertical dividers, each with an outlined green
 * icon and a two-line label.
 */
export function WhyChoose() {
  return (
    <section id="why-choose" className="page-leaf-edge relative bg-cream py-8 sm:py-10 lg:py-14 xl:py-16">
      <Container className="relative">
        <div className="flex items-center justify-center gap-3">
          <span className="h-px w-8 bg-gold" aria-hidden="true" />
          <h2 className="text-base font-semibold text-brand md:text-[clamp(22px,1.8vw,28px)]">
            Why Choose Urban Bites
          </h2>
          <span className="h-px w-8 bg-gold" aria-hidden="true" />
        </div>

        <div className="mt-6 grid grid-cols-2 gap-y-6 lg:mt-8 lg:grid-cols-4">
          {whyChoose.map((item, i) => {
            const Icon = ICONS[item.icon];
            return (
              <div
                key={item.id}
                className={cx(
                  'flex flex-col items-center px-4 text-center',
                  i < whyChoose.length - 1 ? 'lg:border-r lg:border-black/10' : ''
                )}
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full text-brand lg:h-12 lg:w-12">
                  <Icon className="h-7 w-7 lg:h-9 lg:w-9" strokeWidth={1.6} />
                </span>
                <p className="mt-2 text-xs font-semibold leading-snug text-ink sm:text-sm lg:text-base">
                  {item.title}
                </p>
                <p className="text-xs font-medium text-ink-muted sm:text-sm 2xl:text-[15px]">
                  {item.subtitle}
                </p>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

export default WhyChoose;

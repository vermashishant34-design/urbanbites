import { ArrowRight } from 'lucide-react';

import { Button } from '../../../components/ui/Button.jsx';
import { Container } from '../../../components/ui/Container.jsx';
import { SafeImage } from '../../../components/ui/SafeImage.jsx';

const bannerImage =
  '/api/ide/v1/text_to_image?prompt=wood%20fired%20pepperoni%20margherita%20pizza%20with%20basil%20leaves%20and%20cherry%20tomatoes%2C%20warm%20dramatic%20lighting%2C%20dark%20background%2C%20cinematic%20food%20photography&image_size=landscape_16_9';

/**
 * Full-width dark promo banner for the first-order discount.
 */
export function PromoBanner() {
  return (
    <section className="bg-cream py-6 sm:py-8 lg:py-14 xl:py-16">
      <Container>
        <div
          className="relative flex min-h-[150px] items-center overflow-hidden rounded-3xl px-6 py-4 sm:px-10 md:h-[160px] md:min-h-0 md:py-0 lg:h-[172px] lg:px-12"
          style={{ background: 'linear-gradient(135deg, #0F0F0D 0%, #1B1A12 100%)' }}
        >
          <div className="relative z-10 flex flex-1 flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-6 lg:gap-10">
            <div className="shrink-0">
              <h2 className="font-display text-2xl font-bold leading-none text-cream sm:whitespace-nowrap sm:text-4xl lg:text-[42px]">
                Get <em className="text-4xl font-semibold italic text-gold sm:text-6xl">50%</em> OFF
              </h2>
              <p className="mt-1 text-sm font-semibold text-cream sm:whitespace-nowrap sm:text-xl 2xl:text-[22px]">
                on your first order
              </p>
            </div>
            <Button
              as="a"
              href="#popular-dishes"
              variant="gold"
              size="md"
              className="shrink-0 whitespace-nowrap"
            >
              Order Now
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          <div className="pointer-events-none absolute right-0 top-0 h-full w-[55%] overflow-hidden">
            <SafeImage
              src={bannerImage}
              alt=""
              aria-hidden="true"
              loading="lazy"
              tone="dark"
              className="h-full w-[104%] max-w-none object-cover object-center opacity-95"
            />
            <div
              className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#13120E] via-[#13120E]/65 to-transparent md:w-36"
              aria-hidden="true"
            />
          </div>
        </div>
      </Container>
    </section>
  );
}

export default PromoBanner;

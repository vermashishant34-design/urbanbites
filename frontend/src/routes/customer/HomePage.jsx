import { useOutletContext } from 'react-router-dom';

import { PromoTicker } from '../../features/home/components/AnnouncementTicker.jsx';
import { PopularDishes } from '../../features/home/components/FeaturedDishes.jsx';
import { FoodCategories } from '../../features/home/components/FoodCategories.jsx';
import { HeroSection } from '../../features/home/components/HeroSection.jsx';
import { Newsletter } from '../../features/home/components/Newsletter.jsx';
import { PromoBanner } from '../../features/home/components/PromoBanner.jsx';
import { Testimonials } from '../../features/home/components/Testimonials.jsx';
import { WhyChoose } from '../../features/home/components/WhyChoose.jsx';

export function HomePage() {
  const { addToCart } = useOutletContext();

  return (
    <>
      <HeroSection />
      <PromoTicker />
      <FoodCategories />
      <PopularDishes onAddToCart={addToCart} />
      <PromoBanner />
      <WhyChoose />
      <Testimonials />
      <Newsletter />
    </>
  );
}

export default HomePage;

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock,
  Minus,
  Plus,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';

import { Container } from '../../components/ui/Container.jsx';
import { SafeImage } from '../../components/ui/SafeImage.jsx';
import { SectionHeading } from '../../components/ui/SectionHeading.jsx';
import { ROUTES } from '../../constants/index.js';
import { useAuth } from '../../features/auth/context/AuthContext.jsx';
import { savePendingCartItem } from '../../features/auth/utils/pendingCart.js';
import { FoodCustomization } from '../../features/food/components/FoodCustomization.jsx';
import { FoodNotFound } from '../../features/food/components/FoodNotFound.jsx';
import {
  calculateCustomizedUnitPrice,
  findDishById,
  getDefaultCustomizations,
  getRelatedDishes,
} from '../../features/food/utils/foodDetailsHelpers.js';
import { MenuDishCard } from '../../features/menu/components/MenuDishCard.jsx';
import { useMenuCatalog } from '../../features/menu/hooks/useMenuCatalog.js';
import { cx } from '../../lib/cx.js';

/**
 * Customer Food Details page (`/food/:id`).
 * Reuses `menuDishes`, `MenuDishCard`, `SafeImage`, and the shared
 * `CustomerLayout` cart state (`addToCart`).
 */
export function FoodDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToCart } = useOutletContext();

  const { dishes, categories } = useMenuCatalog();

  const dish = useMemo(() => findDishById(dishes, id), [dishes, id]);
  const [quantity, setQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedCustomizations, setSelectedCustomizations] = useState(() =>
    getDefaultCustomizations(dish?.customizations)
  );
  const [addedBanner, setAddedBanner] = useState('');
  const [likedRelated, setLikedRelated] = useState({});

  useEffect(() => {
    setQuantity(1);
    setSelectedImageIndex(0);
    setSelectedCustomizations(getDefaultCustomizations(dish?.customizations));
    setAddedBanner('');
  }, [dish]);

  if (!dish) {
    return (
      <section className="page-leaf-edge bg-cream py-10 sm:py-14">
        <Container>
          <FoodNotFound />
        </Container>
      </section>
    );
  }

  const categoryLabel =
    categories.find((c) => c.id === dish.category)?.label ?? dish.category;

  const galleryImages =
    Array.isArray(dish.images) && dish.images.length > 0 ? dish.images : [dish.image];
  const activeImage = galleryImages[selectedImageIndex] ?? dish.image;

  const isAvailable = dish.isAvailable !== false;
  const hasRating = typeof dish.rating === 'number';
  const unitPrice = calculateCustomizedUnitPrice(
    dish.price,
    dish.customizations,
    selectedCustomizations
  );
  const totalPrice = unitPrice * quantity;
  const relatedDishes = getRelatedDishes(dishes, dish, 4);

  const handleAddToCart = async () => {
    if (!isAvailable) return;
    const hasCustomizations =
      Array.isArray(dish.customizations) && dish.customizations.length > 0;
    const chosenCustomizations = hasCustomizations ? selectedCustomizations : null;

    if (!isAuthenticated) {
      savePendingCartItem({
        dishId: dish.id,
        dishName: dish.name,
        quantity,
        customizations: chosenCustomizations,
      });
      navigate(ROUTES.SIGNUP, {
        state: {
          fromCart: true,
          message: 'Create an account or log in to add items to your cart.',
        },
      });
      return;
    }

    await addToCart?.(
      { ...dish, price: unitPrice },
      quantity,
      chosenCustomizations
    );
    setAddedBanner(`Added ${quantity} × ${dish.name} to your cart.`);
  };

  const toggleRelatedLike = (relatedId) => {
    setLikedRelated((prev) => ({ ...prev, [relatedId]: !prev[relatedId] }));
  };

  return (
    <div className="page-leaf-edge bg-cream py-6 sm:py-10 lg:py-14">
      <Container>
        {/* Breadcrumb & Back to Menu */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm">
            <Link to={ROUTES.HOME} className="font-medium text-ink-muted transition-colors hover:text-brand">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            <Link to={ROUTES.MENU} className="font-medium text-ink-muted transition-colors hover:text-brand">
              Menu
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            <span className="font-medium text-ink-muted">{categoryLabel}</span>
            <ChevronRight className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            <span className="font-semibold text-brand" aria-current="page">
              {dish.name}
            </span>
          </nav>

          <Link
            to={ROUTES.MENU}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand transition-colors hover:text-forest sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Menu
          </Link>
        </div>

        {/* Main 2-column Food Information Section */}
        <div className="mt-6 grid items-start gap-8 lg:mt-8 lg:grid-cols-2 lg:gap-12">
          {/* Left: Image & optional gallery thumbnails */}
          <div className="space-y-3">
            <div className="overflow-hidden rounded-2xl bg-white shadow-[0_6px_20px_rgba(0,0,0,0.08)] ring-1 ring-black/[0.06]">
              <div className="aspect-[4/3] w-full overflow-hidden">
                <SafeImage
                  src={activeImage}
                  alt={dish.name}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {galleryImages.length > 1 ? (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {galleryImages.map((imgSrc, idx) => (
                  <button
                    key={`${imgSrc}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIndex(idx)}
                    aria-label={`View image ${idx + 1} of ${dish.name}`}
                    aria-pressed={idx === selectedImageIndex}
                    className={cx(
                      'h-16 w-20 shrink-0 overflow-hidden rounded-xl ring-2 transition-all',
                      idx === selectedImageIndex
                        ? 'ring-brand'
                        : 'ring-black/10 opacity-75 hover:opacity-100'
                    )}
                  >
                    <SafeImage src={imgSrc} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Right: Food Info, Customization, Quantity, Add to Cart */}
          <div className="card-surface rounded-2xl bg-white p-5 sm:p-7 lg:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
                  {categoryLabel}
                </span>

                {typeof dish.isVeg === 'boolean' ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-semibold text-ink ring-1 ring-black/[0.06]">
                    <span
                      className={cx(
                        'flex h-3.5 w-3.5 items-center justify-center rounded-sm border',
                        dish.isVeg ? 'border-emerald-700' : 'border-red-700'
                      )}
                      aria-hidden="true"
                    >
                      <span
                        className={cx(
                          'h-2 w-2 rounded-full',
                          dish.isVeg ? 'bg-emerald-700' : 'bg-red-700'
                        )}
                      />
                    </span>
                    {dish.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                  </span>
                ) : null}
              </div>

              <span
                className={cx(
                  'rounded-full px-3 py-1 text-xs font-semibold',
                  isAvailable
                    ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                    : 'bg-red-50 text-red-700 ring-1 ring-red-200'
                )}
              >
                {isAvailable ? 'Available' : 'Currently Unavailable'}
              </span>
            </div>

            <h1 className="mt-4 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
              {dish.name}
            </h1>

            {hasRating || dish.prepTime ? (
              <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-ink-muted">
                {hasRating ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                    <Star className="h-4 w-4 fill-gold text-gold" aria-hidden="true" />
                    <span>{dish.rating}</span>
                    {dish.reviews ? (
                      <span className="text-ink-muted">({dish.reviews} reviews)</span>
                    ) : null}
                  </span>
                ) : null}

                {dish.prepTime ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-brand" aria-hidden="true" />
                    <span>{dish.prepTime}</span>
                  </span>
                ) : null}
              </div>
            ) : null}

            <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
              {dish.description}
            </p>

            <div className="mt-5 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-ink sm:text-3xl">₹{unitPrice}</span>
            </div>

            {/* Optional Customizations (rendered when dish data includes options) */}
            <FoodCustomization
              customizations={dish.customizations}
              selected={selectedCustomizations}
              onChange={(next) => {
                setSelectedCustomizations(next);
                setAddedBanner('');
              }}
            />

            {/* Quantity & Add to Cart */}
            <div className="mt-6 flex flex-col gap-3 border-t border-black/[0.06] pt-6 sm:flex-row sm:items-center">
              <div
                className="inline-flex items-center justify-between rounded-full border border-black/15 bg-card px-2 py-1 sm:w-auto"
                role="group"
                aria-label="Quantity selector"
              >
                <button
                  type="button"
                  onClick={() => {
                    setQuantity((q) => Math.max(1, q - 1));
                    setAddedBanner('');
                  }}
                  disabled={quantity <= 1 || !isAvailable}
                  aria-label="Decrease quantity"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-ink transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span
                  data-testid="quantity-value"
                  className="min-w-10 text-center text-sm font-bold text-ink sm:text-base"
                >
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setQuantity((q) => q + 1);
                    setAddedBanner('');
                  }}
                  disabled={!isAvailable}
                  aria-label="Increase quantity"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-ink transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!isAvailable}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-brand px-7 py-3.5 text-sm font-semibold text-cream shadow-lg shadow-brand/25 transition-all duration-200 hover:bg-brand/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-black/25 disabled:shadow-none sm:text-base"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                {isAvailable ? `Add to Cart — ₹${totalPrice}` : 'Currently Unavailable'}
              </button>
            </div>

            {addedBanner ? (
              <div
                role="status"
                aria-live="polite"
                className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 sm:text-sm"
              >
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  {addedBanner}
                </span>
                <Link
                  to={ROUTES.MENU}
                  className="font-semibold text-brand underline-offset-2 hover:underline"
                >
                  Continue browsing
                </Link>
              </div>
            ) : null}
          </div>
        </div>

        {/* Additional Food Information (only data-supported fields) */}
        <section
          aria-label="Dish details"
          className="card-surface mt-8 rounded-2xl bg-card p-5 sm:p-7 lg:mt-12"
        >
          <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
            About This Dish
          </h2>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-brand">
                Description
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{dish.description}</p>
            </div>

            {typeof dish.isVeg === 'boolean' ? (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-brand">
                  Dietary Information
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                  {dish.isVeg
                    ? 'Prepared as a vegetarian dish.'
                    : 'Prepared as a non-vegetarian dish.'}
                </p>
              </div>
            ) : null}

            {Array.isArray(dish.ingredients) && dish.ingredients.length > 0 ? (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-brand">
                  Ingredients
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                  {dish.ingredients.join(', ')}
                </p>
              </div>
            ) : null}

            {Array.isArray(dish.allergens) && dish.allergens.length > 0 ? (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-brand">
                  Allergens
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                  {dish.allergens.join(', ')}
                </p>
              </div>
            ) : null}
          </div>
        </section>

        {/* Related Dishes */}
        {relatedDishes.length > 0 ? (
          <section aria-label="You May Also Like" className="mt-12 lg:mt-16">
            <SectionHeading
              eyebrow="More To Crave"
              title="You May Also Like"
              accent="Like"
              align="center"
            />
            <div className="mt-6 grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-4 lg:mt-8 lg:gap-6">
              {relatedDishes.map((related) => (
                <MenuDishCard
                  key={related.id}
                  dish={related}
                  liked={!!likedRelated[related.id]}
                  onToggleLike={toggleRelatedLike}
                  onAddToCart={addToCart}
                />
              ))}
            </div>
          </section>
        ) : null}
      </Container>
    </div>
  );
}

export default FoodDetailsPage;

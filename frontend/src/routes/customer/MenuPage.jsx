import { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';

import { Container } from '../../components/ui/Container.jsx';
import { SectionHeading } from '../../components/ui/SectionHeading.jsx';
import { MenuDishCard } from '../../features/menu/components/MenuDishCard.jsx';
import { MenuEmptyState } from '../../features/menu/components/MenuEmptyState.jsx';
import { MenuFiltersBar } from '../../features/menu/components/MenuFiltersBar.jsx';
import { useMenuCatalog } from '../../features/menu/hooks/useMenuCatalog.js';
import { filterAndSortDishes } from '../../features/menu/utils/menuFilters.js';

/**
 * Customer Menu page with search, category navigation, Veg/Non-Veg filtering,
 * sorting, favorites, and shared cart integration.
 */
export function MenuPage() {
  const { addToCart } = useOutletContext();
  const { dishes, categories } = useMenuCatalog();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [dietary, setDietary] = useState('all');
  const [sortBy, setSortBy] = useState('popularity');
  const [liked, setLiked] = useState({});

  const visibleDishes = useMemo(
    () => filterAndSortDishes(dishes, { search, category, dietary, sortBy }),
    [dishes, search, category, dietary, sortBy]
  );

  const toggleLike = (id) => {
    setLiked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setDietary('all');
    setSortBy('popularity');
  };

  return (
    <section className="page-leaf-edge bg-cream py-8 sm:py-10 lg:py-14">
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <SectionHeading
            eyebrow="Fresh From Our Kitchen"
            title="Our Full Menu"
            accent="Menu"
            align="center"
          />
          <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base 2xl:text-[16px]">
            Explore freshly prepared burgers, wood-fired pizzas, handmade pasta, wraps, sides,
            drinks, and desserts made to order.
          </p>
        </div>

        <div className="mt-6 lg:mt-8">
          <MenuFiltersBar
            search={search}
            onSearchChange={setSearch}
            category={category}
            onCategoryChange={setCategory}
            categories={categories}
            dietary={dietary}
            onDietaryChange={setDietary}
            sortBy={sortBy}
            onSortChange={setSortBy}
            resultCount={visibleDishes.length}
          />
        </div>

        {visibleDishes.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-3.5 min-[375px]:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:mt-8 lg:grid-cols-4 lg:gap-6">
            {visibleDishes.map((dish) => (
              <MenuDishCard
                key={dish.id}
                dish={dish}
                liked={!!liked[dish.id]}
                onToggleLike={toggleLike}
                onAddToCart={addToCart}
              />
            ))}
          </div>
        ) : (
          <MenuEmptyState onReset={resetFilters} />
        )}
      </Container>
    </section>
  );
}

export default MenuPage;

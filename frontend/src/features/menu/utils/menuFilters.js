/**
 * Pure filtering and sorting helpers for the Customer Menu page.
 */
export function filterAndSortDishes(
  dishes,
  { search = '', category = 'all', dietary = 'all', sortBy = 'popularity' } = {}
) {
  const query = search.trim().toLowerCase();

  const filtered = dishes.filter((dish) => {
    if (category !== 'all' && dish.category !== category) {
      return false;
    }

    if (dietary === 'veg' && !dish.isVeg) {
      return false;
    }

    if (dietary === 'non-veg' && dish.isVeg) {
      return false;
    }

    if (query) {
      const nameMatch = dish.name.toLowerCase().includes(query);
      const descMatch = dish.description.toLowerCase().includes(query);
      if (!nameMatch && !descMatch) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...filtered];

  switch (sortBy) {
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'rating':
      sorted.sort((a, b) => {
        const ratingA = typeof a.rating === 'number' ? a.rating : -1;
        const ratingB = typeof b.rating === 'number' ? b.rating : -1;
        if (ratingB !== ratingA) return ratingB - ratingA;
        return (b.popularity ?? 0) - (a.popularity ?? 0);
      });
      break;
    case 'popularity':
    default:
      sorted.sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
      break;
  }

  return sorted;
}

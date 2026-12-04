/**
 * Pure helpers for the Customer Food Details page.
 */

export function findDishById(dishes, id) {
  if (!id) return null;
  return dishes.find((dish) => dish.id === id) ?? null;
}

export function getRelatedDishes(dishes, currentDish, limit = 4) {
  if (!currentDish) return [];

  const others = dishes.filter((dish) => dish.id !== currentDish.id);
  const sameCategory = others.filter((dish) => dish.category === currentDish.category);
  const otherCategories = others.filter((dish) => dish.category !== currentDish.category);

  return [...sameCategory, ...otherCategories].slice(0, limit);
}

export function getDefaultCustomizations(customizations = []) {
  const initial = {};
  for (const group of customizations) {
    if (group.type === 'multiple') {
      initial[group.id] = [];
    } else if (group.options?.length > 0) {
      initial[group.id] = group.options[0].id;
    }
  }
  return initial;
}

export function calculateCustomizedUnitPrice(basePrice, customizations = [], selected = {}) {
  let extra = 0;
  for (const group of customizations) {
    const choice = selected[group.id];
    if (group.type === 'multiple' && Array.isArray(choice)) {
      for (const optId of choice) {
        const opt = group.options?.find((o) => o.id === optId);
        if (opt?.priceDelta) extra += opt.priceDelta;
      }
    } else if (typeof choice === 'string') {
      const opt = group.options?.find((o) => o.id === choice);
      if (opt?.priceDelta) extra += opt.priceDelta;
    }
  }
  return basePrice + extra;
}

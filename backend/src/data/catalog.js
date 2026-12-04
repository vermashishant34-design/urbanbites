/**
 * Authoritative server-side dish catalog for cart validation and pricing.
 * Never trust prices or availability submitted by the client.
 */
const imageByKey = (key) => `/api/ide/v1/text_to_image?key=${encodeURIComponent(key)}`;

export const AUTHORITATIVE_CATALOG = Object.freeze([
  {
    id: 'classic-burger',
    name: 'Classic Burger',
    category: 'burgers',
    price: 149,
    isVeg: false,
    isAvailable: true,
    image: imageByKey('classic-burger'),
  },
  {
    id: 'margherita-pizza',
    name: 'Margherita Pizza',
    category: 'pizza',
    price: 249,
    isVeg: true,
    isAvailable: true,
    image: imageByKey('margherita-pizza'),
  },
  {
    id: 'french-fries',
    name: 'French Fries',
    category: 'sides',
    price: 99,
    isVeg: true,
    isAvailable: true,
    image: imageByKey('french-fries'),
  },
  {
    id: 'cold-coffee',
    name: 'Cold Coffee',
    category: 'drinks',
    price: 129,
    isVeg: true,
    isAvailable: true,
    image: imageByKey('cold-coffee'),
  },
  {
    id: 'smoky-double-cheeseburger',
    name: 'Smoky Double Cheeseburger',
    category: 'burgers',
    price: 219,
    isVeg: false,
    isAvailable: true,
    image: imageByKey('hero-burger'),
  },
  {
    id: 'pepperoni-margherita-pizza',
    name: 'Pepperoni & Basil Pizza',
    category: 'pizza',
    price: 329,
    isVeg: false,
    isAvailable: true,
    image: imageByKey('pizza-banner'),
  },
  {
    id: 'creamy-herb-tagliatelle',
    name: 'Creamy Herb Tagliatelle',
    category: 'pasta',
    price: 279,
    isVeg: true,
    isAvailable: true,
    image: imageByKey('hero-pasta'),
  },
  {
    id: 'tomato-basil-penne',
    name: 'Roasted Tomato Penne',
    category: 'pasta',
    price: 239,
    isVeg: true,
    isAvailable: true,
    image: imageByKey('pasta'),
  },
  {
    id: 'grilled-chicken-wrap',
    name: 'Grilled Chicken Wrap',
    category: 'wraps',
    price: 189,
    isVeg: false,
    isAvailable: true,
    image: imageByKey('wraps'),
  },
  {
    id: 'iced-lime-cola',
    name: 'Iced Lime Cola',
    category: 'drinks',
    price: 79,
    isVeg: true,
    isAvailable: true,
    image: imageByKey('cola'),
  },
  {
    id: 'chocolate-berry-cake',
    name: 'Chocolate Berry Cake',
    category: 'desserts',
    price: 179,
    isVeg: true,
    isAvailable: true,
    image: imageByKey('dessert'),
  },
]);

export function getCatalogDishById(dishId) {
  return AUTHORITATIVE_CATALOG.find((item) => item.id === dishId) ?? null;
}

export function calculateAuthoritativeUnitPrice(dish, customizations = null) {
  let extra = 0;
  if (customizations && Array.isArray(dish.customizations)) {
    for (const group of dish.customizations) {
      const choice = customizations[group.id];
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
  }
  return dish.price + extra;
}

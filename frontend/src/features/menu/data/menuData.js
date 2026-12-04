/**
 * Mock menu data source for the Customer Menu page.
 * Separated from presentation components so it can be swapped for a backend
 * `/api/v1/menu` response once menu endpoints are implemented.
 *
 * Ratings are included only for items that already have verified fixture data.
 */

const imageByKey = (key) => `/api/ide/v1/text_to_image?key=${encodeURIComponent(key)}`;

export const MENU_CATEGORIES = Object.freeze([
  { id: 'all', label: 'All' },
  { id: 'burgers', label: 'Burgers' },
  { id: 'pizza', label: 'Pizza' },
  { id: 'pasta', label: 'Pasta' },
  { id: 'wraps', label: 'Wraps' },
  { id: 'sides', label: 'Sides' },
  { id: 'drinks', label: 'Drinks' },
  { id: 'desserts', label: 'Desserts' },
]);

export const DIETARY_FILTERS = Object.freeze([
  { id: 'all', label: 'All' },
  { id: 'veg', label: 'Veg' },
  { id: 'non-veg', label: 'Non-Veg' },
]);

export const SORT_OPTIONS = Object.freeze([
  { id: 'popularity', label: 'Popularity' },
  { id: 'price-asc', label: 'Price: Low to High' },
  { id: 'price-desc', label: 'Price: High to Low' },
  { id: 'rating', label: 'Rating' },
]);

export const menuDishes = [
  {
    id: 'classic-burger',
    name: 'Classic Burger',
    description: 'Double seared beef patties, melted cheddar, crisp lettuce, and ripe tomato on a toasted sesame bun.',
    category: 'burgers',
    price: 149,
    isVeg: false,
    popularity: 100,
    rating: 4.7,
    reviews: '12k+',
    image: imageByKey('classic-burger'),
  },
  {
    id: 'margherita-pizza',
    name: 'Margherita Pizza',
    description: 'Hand-stretched sourdough crust baked with San Marzano tomato, fresh mozzarella, and sweet basil.',
    category: 'pizza',
    price: 249,
    isVeg: true,
    popularity: 95,
    rating: 4.7,
    reviews: '8k+',
    image: imageByKey('margherita-pizza'),
  },
  {
    id: 'french-fries',
    name: 'French Fries',
    description: 'Golden, double-cooked potato fries tossed in flaky sea salt and served crisp.',
    category: 'sides',
    price: 99,
    isVeg: true,
    popularity: 90,
    rating: 4.6,
    reviews: '7k+',
    image: imageByKey('french-fries'),
  },
  {
    id: 'cold-coffee',
    name: 'Cold Coffee',
    description: 'Chilled espresso blended with creamy milk, light chocolate drizzle, and whipped cream.',
    category: 'drinks',
    price: 129,
    isVeg: true,
    popularity: 88,
    rating: 4.7,
    reviews: '6k+',
    image: imageByKey('cold-coffee'),
  },
  {
    id: 'smoky-double-cheeseburger',
    name: 'Smoky Double Cheeseburger',
    description: 'Flame-grilled double patty stacked with aged cheddar, caramelized onions, and house smoky sauce.',
    category: 'burgers',
    price: 219,
    isVeg: false,
    popularity: 86,
    image: imageByKey('hero-burger'),
  },
  {
    id: 'pepperoni-margherita-pizza',
    name: 'Pepperoni & Basil Pizza',
    description: 'Wood-fired blistered crust topped with crispy pepperoni, cherry tomatoes, mozzarella, and basil.',
    category: 'pizza',
    price: 329,
    isVeg: false,
    popularity: 84,
    image: imageByKey('pizza-banner'),
  },
  {
    id: 'creamy-herb-tagliatelle',
    name: 'Creamy Herb Tagliatelle',
    description: 'Handmade pasta ribbons tossed in velvety garlic parmesan sauce, cherry tomatoes, and fresh basil.',
    category: 'pasta',
    price: 279,
    isVeg: true,
    popularity: 82,
    image: imageByKey('hero-pasta'),
  },
  {
    id: 'tomato-basil-penne',
    name: 'Roasted Tomato Penne',
    description: 'Al dente penne with blistered cherry tomatoes, shaved parmesan, and cold-pressed olive oil.',
    category: 'pasta',
    price: 239,
    isVeg: true,
    popularity: 78,
    image: imageByKey('pasta'),
  },
  {
    id: 'grilled-chicken-wrap',
    name: 'Grilled Chicken Wrap',
    description: 'Char-grilled spiced chicken strips, crunchy greens, and herb mayo folded in a warm flatbread.',
    category: 'wraps',
    price: 189,
    isVeg: false,
    popularity: 80,
    image: imageByKey('wraps'),
  },
  {
    id: 'iced-lime-cola',
    name: 'Iced Lime Cola',
    description: 'Sparkling cola poured over crystal ice with freshly squeezed lime and a zesty citrus twist.',
    category: 'drinks',
    price: 79,
    isVeg: true,
    popularity: 74,
    image: imageByKey('cola'),
  },
  {
    id: 'chocolate-berry-cake',
    name: 'Chocolate Berry Cake',
    description: 'Rich dark chocolate sponge layered with smooth ganache, fresh seasonal berries, and cream.',
    category: 'desserts',
    price: 179,
    isVeg: true,
    popularity: 85,
    image: imageByKey('dessert'),
  },
];

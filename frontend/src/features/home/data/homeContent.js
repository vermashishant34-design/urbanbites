/**
 * Homepage content for the Urban Bites customer panel.
 * Food photography uses the workspace image-generation endpoint.
 */
const imageUrl = (prompt, imageSize, version) =>
  `/api/ide/v1/text_to_image?prompt=${encodeURIComponent(prompt)}&image_size=${imageSize}${version ? `&v=${version}` : ''}`;

/* ---- Hero carousel ------------------------------------------------------ */

export const heroSlides = [
  {
    id: 'burger',
    badge: 'Delicious • Fresh • Healthy',
    title: ['Cravings deserve', 'something', 'extraordinary.'],
    titleItalic: 2, // index of the word rendered in gold italic
    description: 'Discover delicious food, freshly prepared and delivered to your door.',
    imageAlt: 'Double cheeseburger with lettuce, tomato, cheddar and fries',
    cta: { label: 'Order Now', href: '#popular-dishes' },
    secondaryCta: { label: 'Explore Menu', href: '#categories' },
    image: imageUrl(
      'juicy double cheeseburger sesame bun lettuce tomato melted cheddar double beef patty, french fries behind, flying basil leaves and cherry tomatoes, warm rim lighting, dark moody restaurant background, cinematic food photography',
      'landscape_16_9',
      2
    ),
  },
  {
    id: 'pizza',
    badge: 'Wood-Fired • Handmade',
    title: ['A slice of', 'pure', 'happiness.'],
    titleItalic: 2,
    description: 'Wood-fired pizzas baked to order with fresh mozzarella and basil.',
    imageAlt: 'Wood-fired margherita pizza topped with fresh basil',
    cta: { label: 'Order Now', href: '#popular-dishes' },
    secondaryCta: { label: 'Explore Menu', href: '#categories' },
    image: imageUrl(
      'wood fired margherita pizza fresh basil mozzarella tomato, rustic wooden board, warm moody lighting, dark restaurant background, cinematic food photography',
      'landscape_16_9',
      2
    ),
  },
  {
    id: 'pasta',
    badge: 'Cooked To Order',
    title: ['Comfort in', 'every', 'forkful.'],
    titleItalic: 2,
    description: 'Handmade pasta tossed in rich sauces, finished with fresh herbs.',
    imageAlt: 'Creamy handmade pasta with parmesan and fresh herbs',
    cta: { label: 'Order Now', href: '#popular-dishes' },
    secondaryCta: { label: 'Explore Menu', href: '#categories' },
    image: imageUrl(
      'creamy pasta dish with fresh herbs and parmesan in a ceramic bowl, warm dramatic lighting, dark moody background, cinematic food photography',
      'landscape_16_9',
      2
    ),
  },
];

/* ---- Promo ticker ------------------------------------------------------- */

export const promoItems = [
  { id: 'delivery', icon: 'flame', text: 'Free Delivery on Orders Above ₹499' },
  { id: 'discount', icon: 'star', text: '50% OFF on Your First Order' },
  { id: 'fast', icon: 'scooter', text: 'Fast & Fresh Delivery' },
];

/* ---- Popular categories ------------------------------------------------- */

export const categories = [
  {
    id: 'burgers',
    name: 'Burgers',
    image: imageUrl(
      'juicy cheeseburger with lettuce tomato melted cheese on a dark rustic plate, top down, warm lighting, appetizing food photography',
      'square'
    ),
  },
  {
    id: 'pizza',
    name: 'Pizza',
    image: imageUrl(
      'wood fired margherita pizza with fresh basil on a rustic wooden board, top down, warm lighting, food photography',
      'square'
    ),
  },
  {
    id: 'pasta',
    name: 'Pasta',
    image: imageUrl(
      'fresh pasta with tomato basil and parmesan in a ceramic bowl, top down, warm lighting, food photography',
      'square'
    ),
  },
  {
    id: 'drinks',
    name: 'Drinks',
    image: imageUrl(
      'iced cola drink with lime and ice cubes in a glass on a dark background, refreshing beverage photography, top down',
      'square'
    ),
  },
  {
    id: 'desserts',
    name: 'Desserts',
    image: imageUrl(
      'chocolate cake slice with berries and cream on a white plate, elegant dessert photography, warm lighting',
      'square'
    ),
  },
  {
    id: 'wraps',
    name: 'Wraps',
    image: imageUrl(
      'grilled chicken wraps with fresh vegetables cut in half on a white plate, top down, warm lighting, food photography',
      'square'
    ),
  },
];

/* ---- Popular dishes ----------------------------------------------------- */

export const popularDishes = [
  {
    id: 'classic-burger',
    name: 'Classic Burger',
    price: 149,
    oldPrice: 199,
    rating: 4.7,
    reviews: '12k+',
    tag: 'Bestseller',
    featured: true,
    image: imageUrl(
      'juicy double cheeseburger sesame bun lettuce tomato melted cheddar double beef patty, french fries, warm rim lighting, dark moody background, cinematic food photography',
      'landscape_4_3'
    ),
  },
  {
    id: 'margherita-pizza',
    name: 'Margherita Pizza',
    price: 249,
    rating: 4.7,
    reviews: '8k+',
    image: imageUrl(
      'wood fired margherita pizza fresh basil mozzarella tomato on rustic board, warm lighting, food photography',
      'landscape_4_3'
    ),
  },
  {
    id: 'french-fries',
    name: 'French Fries',
    price: 99,
    rating: 4.6,
    reviews: '7k+',
    image: imageUrl(
      'golden crispy french fries in a bowl with salt, warm lighting, food photography',
      'landscape_4_3'
    ),
  },
  {
    id: 'cold-coffee',
    name: 'Cold Coffee',
    price: 129,
    rating: 4.7,
    reviews: '6k+',
    image: imageUrl(
      'iced cold coffee with whipped cream and chocolate drizzle in a glass, refreshing beverage photography, warm lighting',
      'landscape_4_3'
    ),
  },
];

/* ---- Why choose --------------------------------------------------------- */

export const whyChoose = [
  {
    id: 'quality',
    icon: 'chefHat',
    title: 'Premium Quality',
    subtitle: 'Ingredients',
  },
  {
    id: 'delivery',
    icon: 'bike',
    title: 'Fast Delivery',
    subtitle: 'Always On Time',
  },
  {
    id: 'secure',
    icon: 'shieldCheck',
    title: 'Secure & Easy',
    subtitle: 'Payments',
  },
  {
    id: 'support',
    icon: 'headphones',
    title: '24/7 Customer',
    subtitle: 'Support',
  },
];

/* ---- Testimonials ------------------------------------------------------- */

export const testimonials = [
  {
    id: 'priya',
    name: 'Priya Sharma',
    quote: 'Amazing food and super fast delivery! Absolutely loved it.',
    rating: 5,
    image: imageUrl(
      'friendly young indian woman portrait smiling, warm natural lighting, professional headshot, neutral background',
      'square'
    ),
  },
  {
    id: 'rohit',
    name: 'Rohit Mehta',
    quote: 'Best food ordering experience. Highly recommended!',
    rating: 5,
    image: imageUrl(
      'friendly young indian man portrait smiling, warm natural lighting, professional headshot, neutral background',
      'square'
    ),
  },
  {
    id: 'sneha',
    name: 'Sneha Kapoor',
    quote: 'Delicious taste and great service.',
    rating: 5,
    image: imageUrl(
      'friendly young indian woman portrait smiling warmly, natural lighting, professional headshot, neutral background',
      'square'
    ),
  },
];

/* ---- Footer ------------------------------------------------------------- */

export const footerLinks = {
  quick: [
    { label: 'Home', href: '#top' },
    { label: 'Menu', href: '#categories' },
    { label: 'About', href: '#why-choose' },
    { label: 'Contact', href: '#footer' },
  ],
  support: [
    { label: 'FAQs', href: '#' },
    { label: 'Privacy Policy', href: '#' },
    { label: 'Terms & Conditions', href: '#' },
    { label: 'Help', href: '#' },
  ],
  contact: [
    { icon: 'phone', value: '+91 98765 43210' },
    { icon: 'mail', value: 'hello@urbanbites.com' },
    { icon: 'mapPin', value: '123 Food Street, New Delhi' },
  ],
};

export const homeContent = {
  heroSlides,
  promoItems,
  categories,
  popularDishes,
  whyChoose,
  testimonials,
  footerLinks,
};

export default homeContent;

import mongoose from 'mongoose';

import {
  AUTHORITATIVE_CATALOG,
  getCatalogDishById,
} from '../data/catalog.js';
import { Category } from '../models/category.model.js';
import { FoodItem } from '../models/food.model.js';

export const DEFAULT_CATEGORIES = Object.freeze([
  { slug: 'burgers', name: 'Burgers', sortOrder: 1 },
  { slug: 'pizza', name: 'Pizza', sortOrder: 2 },
  { slug: 'pasta', name: 'Pasta', sortOrder: 3 },
  { slug: 'wraps', name: 'Wraps', sortOrder: 4 },
  { slug: 'sides', name: 'Sides', sortOrder: 5 },
  { slug: 'drinks', name: 'Drinks', sortOrder: 6 },
  { slug: 'desserts', name: 'Desserts', sortOrder: 7 },
]);

const DEFAULT_DESCRIPTIONS = Object.freeze({
  'classic-burger':
    'Double seared beef patties, melted cheddar, crisp lettuce, and ripe tomato on a toasted sesame bun.',
  'margherita-pizza':
    'Hand-stretched sourdough crust baked with San Marzano tomato, fresh mozzarella, and sweet basil.',
  'french-fries':
    'Golden, double-cooked potato fries tossed in flaky sea salt and served crisp.',
  'cold-coffee':
    'Chilled espresso blended with creamy milk, light chocolate drizzle, and whipped cream.',
  'smoky-double-cheeseburger':
    'Flame-grilled double patty layered with smoky chipotle glaze, aged cheddar, and caramelized onions.',
  'pepperoni-margherita-pizza':
    'Wood-fired thin crust topped with spiced pepperoni, blistered cherry tomatoes, and fresh basil.',
  'creamy-herb-tagliatelle':
    'Silky tagliatelle ribbons tossed in roasted garlic cream sauce, garden herbs, and aged parmesan.',
  'tomato-basil-penne':
    'Al dente penne simmered in slow-roasted San Marzano tomato sauce with sweet basil and olive oil.',
  'grilled-chicken-wrap':
    'Herb-marinated chargrilled chicken, crisp greens, pickled onions, and garlic tahini in warm flatbread.',
  'iced-lime-cola':
    'Sparkling craft cola poured over crushed ice with fresh kaffir lime and mint.',
  'chocolate-berry-cake':
    'Rich dark chocolate sponge layered with silky ganache and fresh seasonal berries.',
});

export function slugifyText(value = '') {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

let seedPromise = null;

/**
 * Idempotently seeds default categories and dishes into MongoDB when empty,
 * preserving any items or categories already managed by the admin.
 */
export async function ensureCatalogSeeded() {
  if (mongoose.connection.readyState !== 1) return;

  if (!seedPromise) {
    seedPromise = (async () => {
      const catCount = await Category.countDocuments();
      if (catCount === 0) {
        await Category.insertMany(DEFAULT_CATEGORIES, { ordered: false }).catch(() => {});
      }

      const foodCount = await FoodItem.countDocuments();
      if (foodCount === 0) {
        const categories = await Category.find().lean();
        const catBySlug = new Map(categories.map((c) => [c.slug, c._id]));

        const docs = AUTHORITATIVE_CATALOG.map((item, idx) => ({
          slug: item.id,
          name: item.name,
          description: DEFAULT_DESCRIPTIONS[item.id] || '',
          price: item.price,
          category: item.category,
          categoryRef: catBySlug.get(item.category) ?? null,
          image: item.image,
          isVeg: item.isVeg,
          prepTime: '15-20 mins',
          isAvailable: item.isAvailable !== false,
          isActive: true,
          popularity: Math.max(50, 100 - idx * 4),
          customizations: item.customizations ?? [],
        }));

        await FoodItem.insertMany(docs, { ordered: false }).catch(() => {});
      }
    })().finally(() => {
      seedPromise = null;
    });
  }

  await seedPromise;
}

export async function findFoodItemByIdentifier(idOrSlug) {
  if (!idOrSlug) return null;
  if (mongoose.isValidObjectId(idOrSlug)) {
    const byId = await FoodItem.findById(idOrSlug);
    if (byId) return byId;
  }
  return FoodItem.findOne({ slug: String(idOrSlug).trim().toLowerCase() });
}

/**
 * Authoritative dish lookup for cart and order pricing.
 * Checks MongoDB first; falls back to static catalog only if FoodItem collection
 * has not been seeded yet.
 */
export async function getAuthoritativeDishById(dishId) {
  if (mongoose.connection.readyState === 1) {
    const dbDish = await findFoodItemByIdentifier(dishId);
    if (dbDish) {
      return dbDish.toJSON();
    }
    const hasAnyFood = await FoodItem.exists({});
    if (hasAnyFood) {
      return null;
    }
  }
  return getCatalogDishById(dishId);
}

export async function listPublicMenu() {
  await ensureCatalogSeeded();
  const [categories, dishes] = await Promise.all([
    Category.find().sort({ sortOrder: 1, name: 1 }),
    FoodItem.find({ isActive: true }).sort({ popularity: -1, createdAt: -1 }),
  ]);

  return {
    categories: categories.map((c) => c.toJSON()),
    dishes: dishes.map((d) => d.toJSON()),
  };
}

export async function getPublicDishById(idOrSlug) {
  await ensureCatalogSeeded();
  const dish = await findFoodItemByIdentifier(idOrSlug);
  if (!dish || !dish.isActive) return null;
  return dish.toJSON();
}

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

import { Category } from '../models/category.model.js';
import { FoodItem } from '../models/food.model.js';
import {
  ensureCatalogSeeded,
  findFoodItemByIdentifier,
  getPublicDishById,
  listPublicMenu,
  slugifyText,
} from '../services/menu.service.js';
import { emitMenuUpdated } from '../socket/index.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const MENU_UPLOADS_DIR = path.resolve(__dirname, '../../uploads/menu');

const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function hasValidMagicBytes(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function resolveCategoryOrThrow(categoryInput) {
  const normalized = slugifyText(categoryInput);
  const categoryDoc = await Category.findOne({
    $or: [
      { slug: normalized },
      { name: new RegExp(`^${escapeRegex(String(categoryInput).trim())}$`, 'i') },
    ],
  });
  if (!categoryDoc) {
    throw ApiError.badRequest(`Category "${categoryInput}" does not exist`);
  }
  return categoryDoc;
}

async function generateUniqueFoodSlug(name) {
  const base = slugifyText(name) || `dish-${Date.now()}`;
  const existing = await FoodItem.exists({ slug: base });
  if (!existing) return base;
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base}-${suffix}`;
}

function assertValidObjectIdOrSlug(id) {
  if (!id || typeof id !== 'string' || !id.trim()) {
    throw ApiError.badRequest('Invalid identifier');
  }
}

/* ─────────────────────────────── Public Menu ─────────────────────────────── */

export const getPublicMenu = asyncHandler(async (_req, res) => {
  const menu = await listPublicMenu();
  return res
    .status(200)
    .json(new ApiResponse(200, menu, 'Menu fetched successfully'));
});

export const getPublicDish = asyncHandler(async (req, res) => {
  const dish = await getPublicDishById(req.params.id);
  if (!dish) {
    throw ApiError.notFound('Dish not found');
  }
  return res
    .status(200)
    .json(new ApiResponse(200, { dish }, 'Dish fetched successfully'));
});

/* ─────────────────────────────── Image Upload ────────────────────────────── */

export const uploadMenuImage = asyncHandler(async (req, res) => {
  const { mimeType, data } = req.body;
  const base64Body = data.includes(',') ? data.split(',').pop() : data;
  const buffer = Buffer.from(base64Body, 'base64');

  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    throw ApiError.badRequest('Image size must be between 1 byte and 2 MB');
  }

  if (!hasValidMagicBytes(buffer, mimeType)) {
    throw ApiError.badRequest('File content does not match the declared image type');
  }

  await fs.mkdir(MENU_UPLOADS_DIR, { recursive: true });
  const ext = MIME_TO_EXT[mimeType] || '.jpg';
  const safeName = `${crypto.randomUUID()}${ext}`;
  const targetPath = path.join(MENU_UPLOADS_DIR, safeName);
  await fs.writeFile(targetPath, buffer);

  const imageUrl = `/api/uploads/menu/${safeName}`;
  return res
    .status(201)
    .json(new ApiResponse(201, { imageUrl }, 'Image uploaded successfully'));
});

/* ─────────────────────────────── Admin Food ──────────────────────────────── */

export const getAdminMenu = asyncHandler(async (req, res) => {
  await ensureCatalogSeeded();

  const {
    search = '',
    category = 'all',
    availability = 'all',
    page = '1',
    limit = '20',
  } = req.query;

  const parsedPage = Math.max(1, Number.parseInt(page, 10) || 1);
  const parsedLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));

  const filter = { isActive: true };
  if (category && category !== 'all') {
    filter.category = String(category).trim().toLowerCase();
  }
  if (availability === 'available') {
    filter.isAvailable = true;
  } else if (availability === 'out_of_stock') {
    filter.isAvailable = false;
  }
  if (typeof search === 'string' && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: regex }, { description: regex }];
  }

  const [
    totalItems,
    availableItems,
    outOfStockItems,
    totalCategories,
    filteredCount,
    dishes,
    categories,
  ] = await Promise.all([
    FoodItem.countDocuments({ isActive: true }),
    FoodItem.countDocuments({ isActive: true, isAvailable: true }),
    FoodItem.countDocuments({ isActive: true, isAvailable: false }),
    Category.countDocuments(),
    FoodItem.countDocuments(filter),
    FoodItem.find(filter)
      .sort({ createdAt: -1, popularity: -1 })
      .skip((parsedPage - 1) * parsedLimit)
      .limit(parsedLimit),
    Category.find().sort({ sortOrder: 1, name: 1 }),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        overview: {
          totalItems,
          availableItems,
          outOfStockItems,
          totalCategories,
        },
        dishes: dishes.map((d) => d.toJSON()),
        categories: categories.map((c) => c.toJSON()),
        pagination: {
          page: parsedPage,
          limit: parsedLimit,
          total: filteredCount,
          totalPages: Math.max(1, Math.ceil(filteredCount / parsedLimit)),
        },
      },
      'Admin menu fetched successfully'
    )
  );
});

export const createFoodItem = asyncHandler(async (req, res) => {
  await ensureCatalogSeeded();
  const { name, description, price, category, image, isVeg, prepTime, isAvailable } =
    req.body;

  const categoryDoc = await resolveCategoryOrThrow(category);
  const slug = await generateUniqueFoodSlug(name);

  const dish = await FoodItem.create({
    slug,
    name,
    description,
    price,
    category: categoryDoc.slug,
    categoryRef: categoryDoc._id,
    image,
    isVeg,
    prepTime,
    isAvailable,
    isActive: true,
  });

  emitMenuUpdated({ action: 'created', dishId: dish.slug });

  return res
    .status(201)
    .json(new ApiResponse(201, { dish: dish.toJSON() }, 'Food item created successfully'));
});

export const updateFoodItem = asyncHandler(async (req, res) => {
  await ensureCatalogSeeded();
  const { id } = req.params;
  assertValidObjectIdOrSlug(id);

  const dish = await findFoodItemByIdentifier(id);
  if (!dish || !dish.isActive) {
    throw ApiError.notFound('Food item not found');
  }

  const updates = { ...req.body };
  if (updates.category) {
    const categoryDoc = await resolveCategoryOrThrow(updates.category);
    updates.category = categoryDoc.slug;
    updates.categoryRef = categoryDoc._id;
  }

  Object.assign(dish, updates);
  await dish.save();

  emitMenuUpdated({ action: 'updated', dishId: dish.slug });

  return res
    .status(200)
    .json(new ApiResponse(200, { dish: dish.toJSON() }, 'Food item updated successfully'));
});

export const updateFoodAvailability = asyncHandler(async (req, res) => {
  await ensureCatalogSeeded();
  const { id } = req.params;
  assertValidObjectIdOrSlug(id);

  const dish = await findFoodItemByIdentifier(id);
  if (!dish || !dish.isActive) {
    throw ApiError.notFound('Food item not found');
  }

  dish.isAvailable = req.body.isAvailable;
  await dish.save();

  emitMenuUpdated({
    action: 'availability_changed',
    dishId: dish.slug,
    isAvailable: dish.isAvailable,
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      { dish: dish.toJSON() },
      dish.isAvailable ? 'Dish marked as available' : 'Dish marked as out of stock'
    )
  );
});

export const deleteFoodItem = asyncHandler(async (req, res) => {
  await ensureCatalogSeeded();
  const { id } = req.params;
  assertValidObjectIdOrSlug(id);

  const dish = await findFoodItemByIdentifier(id);
  if (!dish || !dish.isActive) {
    throw ApiError.notFound('Food item not found');
  }

  // Soft-delete preserves historical order references while removing from active menu & checkout
  dish.isActive = false;
  dish.isAvailable = false;
  await dish.save();

  emitMenuUpdated({ action: 'deleted', dishId: dish.slug });

  return res
    .status(200)
    .json(new ApiResponse(200, { dish: dish.toJSON() }, 'Food item removed from active menu'));
});

/* ─────────────────────────────── Categories ──────────────────────────────── */

export const listAdminCategories = asyncHandler(async (_req, res) => {
  await ensureCatalogSeeded();

  const [categories, counts] = await Promise.all([
    Category.find().sort({ sortOrder: 1, name: 1 }),
    FoodItem.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [c._id, c.count]));
  const result = categories.map((cat) => ({
    ...cat.toJSON(),
    itemCount: countMap.get(cat.slug) ?? 0,
  }));

  return res
    .status(200)
    .json(new ApiResponse(200, { categories: result }, 'Categories fetched successfully'));
});

export const createCategory = asyncHandler(async (req, res) => {
  await ensureCatalogSeeded();
  const name = req.body.name.trim();
  const slug = slugifyText(name);
  if (!slug) {
    throw ApiError.badRequest('Category name must contain letters or numbers');
  }

  const existing = await Category.findOne({
    $or: [{ slug }, { name: new RegExp(`^${escapeRegex(name)}$`, 'i') }],
  });
  if (existing) {
    throw ApiError.conflict('A category with this name already exists');
  }

  const maxSort = await Category.findOne().sort({ sortOrder: -1 }).lean();
  const category = await Category.create({
    name,
    slug,
    sortOrder: (maxSort?.sortOrder ?? 0) + 1,
  });

  emitMenuUpdated({ action: 'category_created', category: category.slug });

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        { category: { ...category.toJSON(), itemCount: 0 } },
        'Category created successfully'
      )
    );
});

export const updateCategory = asyncHandler(async (req, res) => {
  await ensureCatalogSeeded();
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw ApiError.badRequest('Invalid category ID');
  }

  const category = await Category.findById(id);
  if (!category) {
    throw ApiError.notFound('Category not found');
  }

  const nextName = req.body.name.trim();
  const duplicate = await Category.findOne({
    _id: { $ne: category._id },
    name: new RegExp(`^${escapeRegex(nextName)}$`, 'i'),
  });
  if (duplicate) {
    throw ApiError.conflict('Another category with this name already exists');
  }

  category.name = nextName;
  await category.save();

  const itemCount = await FoodItem.countDocuments({
    isActive: true,
    category: category.slug,
  });

  emitMenuUpdated({ action: 'category_updated', category: category.slug });

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { category: { ...category.toJSON(), itemCount } },
        'Category updated successfully'
      )
    );
});

export const deleteCategory = asyncHandler(async (req, res) => {
  await ensureCatalogSeeded();
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw ApiError.badRequest('Invalid category ID');
  }

  const category = await Category.findById(id);
  if (!category) {
    throw ApiError.notFound('Category not found');
  }

  const referencingCount = await FoodItem.countDocuments({
    isActive: true,
    category: category.slug,
  });

  const reassignTo = typeof req.query.reassignTo === 'string'
    ? req.query.reassignTo.trim().toLowerCase()
    : '';

  if (referencingCount > 0) {
    if (!reassignTo) {
      throw ApiError.conflict(
        `Cannot delete "${category.name}" because ${referencingCount} food item(s) still use it. Reassign those items to another category first.`
      );
    }
    if (reassignTo === category.slug) {
      throw ApiError.badRequest('Reassignment target must be a different category');
    }

    const targetCategory = await Category.findOne({ slug: reassignTo });
    if (!targetCategory) {
      throw ApiError.notFound('Target reassignment category not found');
    }

    await FoodItem.updateMany(
      { category: category.slug },
      { $set: { category: targetCategory.slug, categoryRef: targetCategory._id } }
    );
  }

  await category.deleteOne();
  emitMenuUpdated({ action: 'category_deleted', category: category.slug });

  return res
    .status(200)
    .json(new ApiResponse(200, null, 'Category deleted successfully'));
});

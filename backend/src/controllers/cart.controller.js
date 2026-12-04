import { calculateAuthoritativeUnitPrice } from '../data/catalog.js';
import { Cart } from '../models/cart.model.js';
import { getAuthoritativeDishById } from '../services/menu.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function buildCartResponse(cartDoc) {
  const items = cartDoc?.items ?? [];
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  return { items, itemCount, subtotal };
}

function buildCartKey(dishId, customizations) {
  if (!customizations || Object.keys(customizations).length === 0) {
    return dishId;
  }
  const sorted = Object.keys(customizations)
    .sort()
    .reduce((acc, key) => {
      acc[key] = customizations[key];
      return acc;
    }, {});
  return `${dishId}:${JSON.stringify(sorted)}`;
}

export const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart && cart.items.length > 0) {
    let changed = false;
    const enrichedItems = [];

    for (const item of cart.items) {
      const dish = await getAuthoritativeDishById(item.dishId);
      const available = Boolean(dish && dish.isActive !== false && dish.isAvailable !== false);
      if (dish && dish.isActive !== false) {
        const nextPrice = calculateAuthoritativeUnitPrice(dish, item.customizations);
        if (item.unitPrice !== nextPrice || item.name !== dish.name || item.image !== dish.image) {
          item.unitPrice = nextPrice;
          item.name = dish.name;
          item.image = dish.image;
          item.isVeg = dish.isVeg;
          changed = true;
        }
      }
      const plain = typeof item.toObject === 'function' ? item.toObject() : { ...item };
      enrichedItems.push({ ...plain, isAvailable: available });
    }

    if (changed) {
      await cart.save();
    }

    return res.status(200).json(
      new ApiResponse(
        200,
        buildCartResponse({ items: enrichedItems }),
        'Cart fetched successfully'
      )
    );
  }

  return res
    .status(200)
    .json(new ApiResponse(200, buildCartResponse(cart), 'Cart fetched successfully'));
});

export const addCartItem = asyncHandler(async (req, res) => {
  const { dishId, quantity, customizations } = req.body;

  const dish = await getAuthoritativeDishById(dishId);
  if (!dish || dish.isActive === false) {
    throw ApiError.notFound('Dish not found');
  }
  if (!dish.isAvailable) {
    throw ApiError.badRequest('This dish is currently unavailable');
  }

  const unitPrice = calculateAuthoritativeUnitPrice(dish, customizations);
  const cartKey = buildCartKey(dish.id, customizations);

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = new Cart({ user: req.user._id, items: [] });
  }

  const existingIndex = cart.items.findIndex((item) => item.cartKey === cartKey);
  if (existingIndex >= 0) {
    cart.items[existingIndex].quantity = Math.min(
      50,
      cart.items[existingIndex].quantity + quantity
    );
    cart.items[existingIndex].unitPrice = unitPrice;
  } else {
    cart.items.push({
      dishId: dish.id,
      cartKey,
      name: dish.name,
      image: dish.image,
      isVeg: dish.isVeg,
      unitPrice,
      quantity,
      customizations: customizations ?? null,
    });
  }

  await cart.save();

  return res
    .status(200)
    .json(new ApiResponse(200, buildCartResponse(cart), 'Item added to cart'));
});

export const updateCartItemQuantity = asyncHandler(async (req, res) => {
  const { cartKey } = req.params;
  const { quantity } = req.body;

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    throw ApiError.notFound('Cart not found');
  }

  const itemIndex = cart.items.findIndex((item) => item.cartKey === cartKey);
  if (itemIndex < 0) {
    throw ApiError.notFound('Cart item not found');
  }

  const item = cart.items[itemIndex];
  const dish = await getAuthoritativeDishById(item.dishId);
  if (!dish || dish.isActive === false) {
    throw ApiError.notFound('Dish not found');
  }
  if (!dish.isAvailable) {
    throw ApiError.badRequest('This dish is currently unavailable');
  }

  item.unitPrice = calculateAuthoritativeUnitPrice(dish, item.customizations);
  item.quantity = quantity;

  await cart.save();

  return res
    .status(200)
    .json(new ApiResponse(200, buildCartResponse(cart), 'Cart item quantity updated'));
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const { cartKey } = req.params;

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    throw ApiError.notFound('Cart not found');
  }

  const initialLength = cart.items.length;
  cart.items = cart.items.filter((item) => item.cartKey !== cartKey);
  if (cart.items.length === initialLength) {
    throw ApiError.notFound('Cart item not found');
  }

  await cart.save();

  return res
    .status(200)
    .json(new ApiResponse(200, buildCartResponse(cart), 'Item removed from cart'));
});

export const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate(
    { user: req.user._id },
    { $set: { items: [] } },
    { new: true }
  );

  return res
    .status(200)
    .json(new ApiResponse(200, { items: [], itemCount: 0, subtotal: 0 }, 'Cart cleared'));
});

import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Razorpay from 'razorpay';

import { env } from '../config/env.js';
import { ORDER_STATUS, PAYMENT_METHODS, PAYMENT_STATUS } from '../constants/index.js';
import { calculateAuthoritativeUnitPrice } from '../data/catalog.js';
import { getAuthoritativeDishById } from '../services/menu.service.js';
import { Address } from '../models/address.model.js';
import { Cart } from '../models/cart.model.js';
import { Order } from '../models/order.model.js';
import {
  emitAdminNewOrder,
  emitOrderStatusUpdate,
} from '../socket/index.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { calculateOrderPricing } from '../utils/pricing.js';

function generateOrderNumber() {
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `UB-${Date.now().toString().slice(-6)}-${random}`;
}

export const createOrder = asyncHandler(async (req, res) => {
  const { addressId, newAddress, paymentMethod, idempotencyKey } = req.body;

  if (idempotencyKey) {
    const existingOrder = await Order.findOne({
      user: req.user._id,
      idempotencyKey,
    });
    if (existingOrder) {
      return res
        .status(200)
        .json(new ApiResponse(200, { order: existingOrder }, 'Order already placed'));
    }
  }

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart || cart.items.length === 0) {
    throw ApiError.badRequest('Your cart is empty');
  }

  // Validate every item against authoritative server catalog
  const verifiedItems = await Promise.all(
    cart.items.map(async (item) => {
      const dish = await getAuthoritativeDishById(item.dishId);
      if (!dish || dish.isActive === false) {
        throw ApiError.notFound(`Dish "${item.name}" is no longer available`);
      }
      if (!dish.isAvailable) {
        throw ApiError.badRequest(`"${dish.name}" is currently unavailable`);
      }
      return {
        dishId: dish.id,
        cartKey: item.cartKey,
        name: dish.name,
        image: dish.image,
        isVeg: dish.isVeg,
        unitPrice: calculateAuthoritativeUnitPrice(dish, item.customizations),
        quantity: item.quantity,
        customizations: item.customizations ?? null,
      };
    })
  );

  const pricing = calculateOrderPricing(verifiedItems);

  // Resolve or save delivery address
  let resolvedAddress;
  if (addressId) {
    resolvedAddress = await Address.findOne({ _id: addressId, user: req.user._id });
    if (!resolvedAddress) {
      throw ApiError.notFound('Selected delivery address not found');
    }
  } else {
    resolvedAddress = await Address.create({
      ...newAddress,
      user: req.user._id,
    });
  }

  const shippingAddress = {
    fullName: resolvedAddress.fullName,
    mobile: resolvedAddress.mobile,
    houseNo: resolvedAddress.houseNo,
    street: resolvedAddress.street,
    landmark: resolvedAddress.landmark || '',
    city: resolvedAddress.city,
    state: resolvedAddress.state,
    pinCode: resolvedAddress.pinCode,
  };

  if (paymentMethod === PAYMENT_METHODS.RAZORPAY) {
    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
      throw new ApiError(
        501,
        'Razorpay online payment is not configured on the server yet. Please use Cash on Delivery.'
      );
    }

    const razorpay = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });

    const orderNumber = generateOrderNumber();
    const rzpOrder = await razorpay.orders.create({
      amount: pricing.total * 100,
      currency: 'INR',
      receipt: orderNumber,
    });

    const order = await Order.create({
      user: req.user._id,
      orderNumber,
      items: verifiedItems,
      shippingAddress,
      pricing,
      paymentMethod,
      paymentStatus: PAYMENT_STATUS.PENDING,
      razorpayOrderId: rzpOrder.id,
      status: ORDER_STATUS.PENDING,
      statusHistory: [{ status: ORDER_STATUS.PENDING, timestamp: new Date() }],
      idempotencyKey: idempotencyKey || null,
    });

    return res.status(201).json(
      new ApiResponse(
        201,
        {
          order,
          razorpay: {
            orderId: rzpOrder.id,
            amount: rzpOrder.amount,
            currency: rzpOrder.currency,
            keyId: env.RAZORPAY_KEY_ID,
          },
        },
        'Razorpay order created'
      )
    );
  }

  // Cash on Delivery (COD)
  const now = new Date();
  const order = await Order.create({
    user: req.user._id,
    orderNumber: generateOrderNumber(),
    items: verifiedItems,
    shippingAddress,
    pricing,
    paymentMethod: PAYMENT_METHODS.COD,
    paymentStatus: PAYMENT_STATUS.PENDING,
    status: ORDER_STATUS.CONFIRMED,
    statusHistory: [
      { status: ORDER_STATUS.PENDING, timestamp: now },
      { status: ORDER_STATUS.CONFIRMED, timestamp: now },
    ],
    idempotencyKey: idempotencyKey || null,
  });

  // Clear cart only after order creation succeeds
  cart.items = [];
  await cart.save();
  emitAdminNewOrder(order);

  return res
    .status(201)
    .json(new ApiResponse(201, { order }, 'Order placed successfully'));
});

export const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  if (!env.RAZORPAY_KEY_SECRET) {
    throw new ApiError(501, 'Razorpay is not configured on the server');
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id }).populate(
    'assignedRider',
    'fullName phone'
  );
  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  if (order.razorpayOrderId !== razorpay_order_id) {
    throw ApiError.badRequest('Razorpay order ID mismatch');
  }

  const expectedSignature = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const actualBuf = Buffer.from(String(razorpay_signature || ''), 'utf8');
  const isSignatureValid =
    expectedBuf.length === actualBuf.length &&
    crypto.timingSafeEqual(expectedBuf, actualBuf);

  if (!isSignatureValid) {
    order.paymentStatus = PAYMENT_STATUS.FAILED;
    await order.save();
    throw ApiError.badRequest('Payment signature verification failed');
  }

  order.paymentStatus = PAYMENT_STATUS.PAID;
  order.razorpayPaymentId = razorpay_payment_id;
  order.status = ORDER_STATUS.CONFIRMED;
  order.statusHistory = [
    ...(order.statusHistory ?? []),
    { status: ORDER_STATUS.CONFIRMED, timestamp: new Date() },
  ];
  await order.save();
  emitOrderStatusUpdate(order);
  emitAdminNewOrder(order);

  await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });

  return res
    .status(200)
    .json(new ApiResponse(200, { order }, 'Payment verified and order confirmed'));
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('assignedRider', 'fullName phone'),
    Order.countDocuments({ user: req.user._id }),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        orders,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      },
      'Orders fetched successfully'
    )
  );
});

export const getOrderById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw ApiError.badRequest('Invalid order ID');
  }

  const order = await Order.findOne({ _id: req.params.id, user: req.user._id }).populate(
    'assignedRider',
    'fullName phone'
  );
  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { order }, 'Order fetched successfully'));
});

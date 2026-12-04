import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

import {
  DELIVERY_STATUS,
  ORDER_STATUS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  ROLES,
} from '../constants/index.js';
import { Order } from '../models/order.model.js';
import { User } from '../models/user.model.js';
import {
  emitAdminOrderUpdated,
  emitOrderStatusUpdate,
  emitRiderAssigned,
  emitRiderOrderUpdated,
} from '../socket/index.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getAllowedNextStatuses,
  isValidOrderTransition,
} from '../utils/orderTransitions.js';

const ACTIVE_DELIVERY_STATUSES = [
  DELIVERY_STATUS.ASSIGNED,
  DELIVERY_STATUS.ACCEPTED,
  DELIVERY_STATUS.PICKED_UP,
  DELIVERY_STATUS.OUT_FOR_DELIVERY,
];

function isRevenueEligible(order) {
  if (order.status === ORDER_STATUS.CANCELLED) return false;
  if (order.paymentStatus === PAYMENT_STATUS.FAILED) return false;
  if (order.paymentMethod === PAYMENT_METHODS.RAZORPAY && order.paymentStatus !== PAYMENT_STATUS.PAID) {
    return false;
  }
  return true;
}

export const getAdminDashboard = asyncHandler(async (_req, res) => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [allOrders, recentOrders] = await Promise.all([
    Order.find({}).select('status paymentMethod paymentStatus pricing.total createdAt'),
    Order.find({})
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('user', 'fullName email phone'),
  ]);

  let pendingOrders = 0;
  let preparingOrders = 0;
  let outForDeliveryOrders = 0;
  let deliveredOrders = 0;
  let totalRevenue = 0;
  let todaysRevenue = 0;

  for (const order of allOrders) {
    if (order.status === ORDER_STATUS.PENDING) pendingOrders += 1;
    if (order.status === ORDER_STATUS.PREPARING) preparingOrders += 1;
    if (order.status === ORDER_STATUS.OUT_FOR_DELIVERY) outForDeliveryOrders += 1;
    if (order.status === ORDER_STATUS.DELIVERED) deliveredOrders += 1;

    if (isRevenueEligible(order)) {
      const amount = order.pricing?.total ?? 0;
      totalRevenue += amount;
      if (order.createdAt >= startOfToday) {
        todaysRevenue += amount;
      }
    }
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        stats: {
          totalOrders: allOrders.length,
          pendingOrders,
          preparingOrders,
          outForDeliveryOrders,
          deliveredOrders,
          totalRevenue,
          todaysRevenue,
        },
        recentOrders,
      },
      'Admin dashboard fetched successfully'
    )
  );
});

export const listAdminOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const filter = {};
  const { status, search, date } = req.query;

  if (status && status !== 'all') {
    filter.status = status;
  }

  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const start = new Date(`${date}T00:00:00.000Z`);
    const end = new Date(`${date}T23:59:59.999Z`);
    filter.createdAt = { $gte: start, $lte: end };
  }

  if (search && typeof search === 'string' && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ orderNumber: regex }, { 'shippingAddress.fullName': regex }];
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('user', 'fullName email phone')
      .populate('assignedRider', 'fullName email phone'),
    Order.countDocuments(filter),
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
      'Admin orders fetched successfully'
    )
  );
});

export const getAdminOrderById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw ApiError.badRequest('Invalid order ID');
  }

  const order = await Order.findById(req.params.id)
    .populate('user', 'fullName email phone')
    .populate('assignedRider', 'fullName email phone');
  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        order,
        allowedNextStatuses: getAllowedNextStatuses(order.status),
      },
      'Order details fetched successfully'
    )
  );
});

export const updateAdminOrderStatus = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw ApiError.badRequest('Invalid order ID');
  }

  const { status: nextStatus } = req.body;
  const order = await Order.findById(req.params.id)
    .populate('user', 'fullName email phone')
    .populate('assignedRider', 'fullName email phone');
  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  if (!isValidOrderTransition(order.status, nextStatus)) {
    throw ApiError.badRequest(
      `Cannot transition order from "${order.status}" to "${nextStatus}"`
    );
  }

  if (
    order.paymentMethod === PAYMENT_METHODS.RAZORPAY &&
    order.paymentStatus !== PAYMENT_STATUS.PAID &&
    nextStatus !== ORDER_STATUS.CANCELLED
  ) {
    throw ApiError.badRequest(
      'Cannot advance an unpaid online order until Razorpay payment is verified'
    );
  }

  if (nextStatus === ORDER_STATUS.OUT_FOR_DELIVERY && !order.assignedRider) {
    throw ApiError.badRequest(
      'Please assign a delivery rider before marking this order as Out for Delivery.'
    );
  }

  order.status = nextStatus;
  order.statusHistory = [
    ...(order.statusHistory ?? []),
    { status: nextStatus, timestamp: new Date() },
  ];

  if (nextStatus === ORDER_STATUS.OUT_FOR_DELIVERY) {
    order.deliveryStatus = DELIVERY_STATUS.OUT_FOR_DELIVERY;
  }

  if (nextStatus === ORDER_STATUS.DELIVERED) {
    if (order.assignedRider) {
      order.deliveryStatus = DELIVERY_STATUS.DELIVERED;
      order.deliveredAt = order.deliveredAt || new Date();
    }
    if (order.paymentMethod === PAYMENT_METHODS.COD) {
      order.paymentStatus = PAYMENT_STATUS.PAID;
    }
  }

  let previouslyAssignedRiderId = null;
  if (nextStatus === ORDER_STATUS.CANCELLED && order.assignedRider) {
    previouslyAssignedRiderId = order.assignedRider._id
      ? String(order.assignedRider._id)
      : String(order.assignedRider);
    order.assignedRider = null;
    order.deliveryStatus = DELIVERY_STATUS.UNASSIGNED;
  }

  await order.save();

  emitOrderStatusUpdate(order);
  emitAdminOrderUpdated(order);
  if (previouslyAssignedRiderId) {
    emitRiderOrderUpdated(previouslyAssignedRiderId, order);
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        order,
        allowedNextStatuses: getAllowedNextStatuses(order.status),
      },
      'Order status updated successfully'
    )
  );
});

export const listAdminRiders = asyncHandler(async (req, res) => {
  const [riders, activeOrders] = await Promise.all([
    User.find({ role: ROLES.RIDER })
      .select('fullName email phone createdAt')
      .sort({ fullName: 1 }),
    Order.find({
      assignedRider: { $ne: null },
      deliveryStatus: { $in: ACTIVE_DELIVERY_STATUSES },
      status: { $nin: [ORDER_STATUS.CANCELLED, ORDER_STATUS.DELIVERED] },
    }).select('assignedRider orderNumber deliveryStatus'),
  ]);

  const activeByRiderId = new Map();
  for (const ord of activeOrders) {
    const rId = String(ord.assignedRider);
    if (!activeByRiderId.has(rId)) {
      activeByRiderId.set(rId, {
        _id: String(ord._id),
        orderNumber: ord.orderNumber,
        deliveryStatus: ord.deliveryStatus,
      });
    }
  }

  let enrichedRiders = riders.map((r) => {
    const plain = r.toJSON();
    const activeOrder = activeByRiderId.get(String(plain._id)) ?? null;
    return {
      ...plain,
      isAvailable: !activeOrder,
      activeOrder,
    };
  });

  if (req.query.availableOnly === 'true') {
    enrichedRiders = enrichedRiders.filter((r) => r.isAvailable);
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { riders: enrichedRiders }, 'Riders fetched successfully'));
});

export const createAdminRider = asyncHandler(async (req, res) => {
  const { fullName, email, phone, password } = req.body;
  const existing = await User.exists({ email });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const rider = await User.create({
    fullName,
    email,
    phone,
    passwordHash,
    role: ROLES.RIDER,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, { rider: rider.toJSON() }, 'Rider account created successfully'));
});

export const assignOrderToRider = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw ApiError.badRequest('Invalid order ID');
  }

  const { riderId } = req.body;
  if (!mongoose.isValidObjectId(riderId)) {
    throw ApiError.badRequest('Invalid rider ID');
  }

  const [order, rider] = await Promise.all([
    Order.findById(req.params.id).populate('user', 'fullName email phone'),
    User.findOne({ _id: riderId, role: ROLES.RIDER }).select('fullName email phone role'),
  ]);

  if (!order) {
    throw ApiError.notFound('Order not found');
  }
  if (!rider) {
    throw ApiError.notFound('Rider account not found');
  }

  if (
    order.status === ORDER_STATUS.DELIVERED ||
    order.status === ORDER_STATUS.CANCELLED
  ) {
    throw ApiError.badRequest(
      `Cannot assign a rider to a ${order.status} order`
    );
  }

  if (
    order.paymentMethod === PAYMENT_METHODS.RAZORPAY &&
    order.paymentStatus !== PAYMENT_STATUS.PAID
  ) {
    throw ApiError.badRequest(
      'Cannot assign a rider to an unpaid Razorpay order'
    );
  }

  if (
    order.deliveryStatus === DELIVERY_STATUS.OUT_FOR_DELIVERY ||
    order.deliveryStatus === DELIVERY_STATUS.DELIVERED
  ) {
    throw ApiError.badRequest(
      `Cannot reassign an order that is already ${order.deliveryStatus.replace(/_/g, ' ')}`
    );
  }

  const busyOrder = await Order.findOne({
    _id: { $ne: order._id },
    assignedRider: rider._id,
    deliveryStatus: { $in: ACTIVE_DELIVERY_STATUSES },
    status: { $nin: [ORDER_STATUS.CANCELLED, ORDER_STATUS.DELIVERED] },
  }).select('orderNumber');

  if (busyOrder) {
    throw ApiError.conflict(
      `${rider.fullName} is currently busy with active order ${busyOrder.orderNumber}.`
    );
  }

  let updatedOrder;
  try {
    updatedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        status: { $nin: [ORDER_STATUS.DELIVERED, ORDER_STATUS.CANCELLED] },
        deliveryStatus: {
          $nin: [DELIVERY_STATUS.OUT_FOR_DELIVERY, DELIVERY_STATUS.DELIVERED],
        },
      },
      {
        $set: {
          assignedRider: rider._id,
          deliveryStatus: DELIVERY_STATUS.ASSIGNED,
          assignedAt: new Date(),
          acceptedAt: null,
          pickedUpAt: null,
        },
      },
      { new: true }
    )
      .populate('user', 'fullName email phone')
      .populate('assignedRider', 'fullName email phone');
  } catch (err) {
    if (err?.code === 11000) {
      throw ApiError.conflict(
        `${rider.fullName} was just assigned to another active delivery. Please select another available rider.`
      );
    }
    throw err;
  }

  if (!updatedOrder) {
    throw ApiError.badRequest('Order is no longer eligible for rider assignment');
  }

  emitRiderAssigned(rider._id, updatedOrder);
  emitOrderStatusUpdate(updatedOrder);
  emitAdminOrderUpdated(updatedOrder);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        order: updatedOrder,
        allowedNextStatuses: getAllowedNextStatuses(updatedOrder.status),
      },
      `Order assigned to ${rider.fullName}`
    )
  );
});

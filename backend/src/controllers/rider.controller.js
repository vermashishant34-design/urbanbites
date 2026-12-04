import mongoose from 'mongoose';

import {
  DELIVERY_STATUS,
  ORDER_STATUS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
} from '../constants/index.js';
import { Order } from '../models/order.model.js';
import {
  emitAdminOrderUpdated,
  emitOrderStatusUpdate,
  emitRiderOrderUpdated,
} from '../socket/index.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { isValidOrderTransition } from '../utils/orderTransitions.js';

const ACTIVE_DELIVERY_STATUSES = [
  DELIVERY_STATUS.ASSIGNED,
  DELIVERY_STATUS.ACCEPTED,
  DELIVERY_STATUS.PICKED_UP,
  DELIVERY_STATUS.OUT_FOR_DELIVERY,
];

async function findAssignedOrderOrThrow(orderId, riderId) {
  if (!mongoose.isValidObjectId(orderId)) {
    throw ApiError.badRequest('Invalid order ID');
  }

  const order = await Order.findById(orderId)
    .populate('user', 'fullName email phone')
    .populate('assignedRider', 'fullName email phone');

  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  const assignedId = order.assignedRider?._id
    ? String(order.assignedRider._id)
    : order.assignedRider
      ? String(order.assignedRider)
      : '';

  if (!assignedId || assignedId !== String(riderId)) {
    throw ApiError.forbidden('This order is not assigned to your rider account');
  }

  if (order.status === ORDER_STATUS.CANCELLED) {
    throw ApiError.badRequest('Cancelled orders cannot be updated');
  }

  return order;
}

export const getRiderDashboard = asyncHandler(async (req, res) => {
  const riderId = req.user._id;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [orders, activeOrders] = await Promise.all([
    Order.find({ assignedRider: riderId }).select(
      'deliveryStatus status deliveredAt createdAt'
    ),
    Order.find({
      assignedRider: riderId,
      deliveryStatus: { $in: ACTIVE_DELIVERY_STATUSES },
      status: { $ne: ORDER_STATUS.CANCELLED },
    })
      .sort({ assignedAt: -1, createdAt: -1 })
      .populate('user', 'fullName email phone'),
  ]);

  let activeDeliveries = 0;
  let completedDeliveries = 0;
  let todaysDeliveries = 0;

  for (const ord of orders) {
    if (
      ACTIVE_DELIVERY_STATUSES.includes(ord.deliveryStatus) &&
      ord.status !== ORDER_STATUS.CANCELLED
    ) {
      activeDeliveries += 1;
    }
    if (ord.deliveryStatus === DELIVERY_STATUS.DELIVERED || ord.status === ORDER_STATUS.DELIVERED) {
      completedDeliveries += 1;
      const doneAt = ord.deliveredAt || ord.createdAt;
      if (doneAt >= startOfToday) {
        todaysDeliveries += 1;
      }
    }
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        stats: {
          totalAssigned: orders.length,
          activeDeliveries,
          completedDeliveries,
          todaysDeliveries,
        },
        activeOrders,
      },
      'Rider dashboard fetched successfully'
    )
  );
});

export const listRiderOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({
    assignedRider: req.user._id,
    deliveryStatus: { $in: ACTIVE_DELIVERY_STATUSES },
    status: { $ne: ORDER_STATUS.CANCELLED },
  })
    .sort({ assignedAt: -1, createdAt: -1 })
    .populate('user', 'fullName email phone');

  return res
    .status(200)
    .json(new ApiResponse(200, { orders }, 'Assigned orders fetched successfully'));
});

export const listRiderHistory = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 15));
  const skip = (page - 1) * limit;

  const filter = {
    assignedRider: req.user._id,
    $or: [
      { deliveryStatus: DELIVERY_STATUS.DELIVERED },
      { status: ORDER_STATUS.DELIVERED },
    ],
  };

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ deliveredAt: -1, updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('user', 'fullName email phone'),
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
      'Delivery history fetched successfully'
    )
  );
});

export const acceptAssignedOrder = asyncHandler(async (req, res) => {
  const order = await findAssignedOrderOrThrow(req.params.id, req.user._id);

  if (order.deliveryStatus !== DELIVERY_STATUS.ASSIGNED) {
    throw ApiError.badRequest(
      `Cannot accept assignment when delivery status is "${order.deliveryStatus}"`
    );
  }

  order.deliveryStatus = DELIVERY_STATUS.ACCEPTED;
  order.acceptedAt = new Date();
  await order.save();

  emitAdminOrderUpdated(order);
  emitRiderOrderUpdated(req.user._id, order);

  return res
    .status(200)
    .json(new ApiResponse(200, { order }, 'Delivery assignment accepted'));
});

export const pickupAssignedOrder = asyncHandler(async (req, res) => {
  const order = await findAssignedOrderOrThrow(req.params.id, req.user._id);

  if (order.deliveryStatus !== DELIVERY_STATUS.ACCEPTED) {
    throw ApiError.badRequest(
      `Cannot confirm pickup when delivery status is "${order.deliveryStatus}"`
    );
  }

  if (order.status !== ORDER_STATUS.READY_FOR_PICKUP) {
    throw ApiError.badRequest(
      'Order must be marked Ready for Pickup before confirming pickup'
    );
  }

  order.deliveryStatus = DELIVERY_STATUS.PICKED_UP;
  order.pickedUpAt = new Date();
  await order.save();

  emitAdminOrderUpdated(order);
  emitRiderOrderUpdated(req.user._id, order);

  return res
    .status(200)
    .json(new ApiResponse(200, { order }, 'Order pickup confirmed'));
});

export const markOutForDelivery = asyncHandler(async (req, res) => {
  const order = await findAssignedOrderOrThrow(req.params.id, req.user._id);

  if (order.deliveryStatus !== DELIVERY_STATUS.PICKED_UP) {
    throw ApiError.badRequest(
      `Cannot mark Out for Delivery when delivery status is "${order.deliveryStatus}"`
    );
  }

  if (!isValidOrderTransition(order.status, ORDER_STATUS.OUT_FOR_DELIVERY)) {
    throw ApiError.badRequest(
      `Cannot transition order from "${order.status}" to "${ORDER_STATUS.OUT_FOR_DELIVERY}"`
    );
  }

  if (
    order.paymentMethod === PAYMENT_METHODS.RAZORPAY &&
    order.paymentStatus !== PAYMENT_STATUS.PAID
  ) {
    throw ApiError.badRequest('Cannot dispatch an unpaid Razorpay order');
  }

  order.deliveryStatus = DELIVERY_STATUS.OUT_FOR_DELIVERY;
  order.status = ORDER_STATUS.OUT_FOR_DELIVERY;
  order.statusHistory = [
    ...(order.statusHistory ?? []),
    { status: ORDER_STATUS.OUT_FOR_DELIVERY, timestamp: new Date() },
  ];
  await order.save();

  emitOrderStatusUpdate(order);
  emitAdminOrderUpdated(order);
  emitRiderOrderUpdated(req.user._id, order);

  return res
    .status(200)
    .json(new ApiResponse(200, { order }, 'Order marked as Out for Delivery'));
});

export const completeDelivery = asyncHandler(async (req, res) => {
  const order = await findAssignedOrderOrThrow(req.params.id, req.user._id);

  if (
    order.deliveryStatus === DELIVERY_STATUS.DELIVERED ||
    order.status === ORDER_STATUS.DELIVERED
  ) {
    throw ApiError.badRequest('Order has already been delivered');
  }

  if (order.deliveryStatus !== DELIVERY_STATUS.OUT_FOR_DELIVERY) {
    throw ApiError.badRequest(
      `Cannot complete delivery when delivery status is "${order.deliveryStatus}"`
    );
  }

  if (!isValidOrderTransition(order.status, ORDER_STATUS.DELIVERED)) {
    throw ApiError.badRequest(
      `Cannot transition order from "${order.status}" to "${ORDER_STATUS.DELIVERED}"`
    );
  }

  if (
    order.paymentMethod === PAYMENT_METHODS.RAZORPAY &&
    order.paymentStatus !== PAYMENT_STATUS.PAID
  ) {
    throw ApiError.badRequest(
      'Cannot complete delivery for an unpaid Razorpay order'
    );
  }

  order.deliveryStatus = DELIVERY_STATUS.DELIVERED;
  order.deliveredAt = new Date();
  order.status = ORDER_STATUS.DELIVERED;
  order.statusHistory = [
    ...(order.statusHistory ?? []),
    { status: ORDER_STATUS.DELIVERED, timestamp: new Date() },
  ];

  if (order.paymentMethod === PAYMENT_METHODS.COD) {
    order.paymentStatus = PAYMENT_STATUS.PAID;
  }

  await order.save();

  emitOrderStatusUpdate(order);
  emitAdminOrderUpdated(order);
  emitRiderOrderUpdated(req.user._id, order);

  return res
    .status(200)
    .json(new ApiResponse(200, { order }, 'Delivery completed successfully'));
});

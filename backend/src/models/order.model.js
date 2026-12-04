import mongoose from 'mongoose';

import {
  DELIVERY_STATUS,
  DELIVERY_STATUS_VALUES,
  ORDER_STATUS,
  ORDER_STATUS_VALUES,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  PAYMENT_STATUS_VALUES,
} from '../constants/index.js';

const orderItemSchema = new mongoose.Schema(
  {
    dishId: { type: String, required: true },
    cartKey: { type: String, required: true },
    name: { type: String, required: true },
    image: { type: String, default: '' },
    isVeg: { type: Boolean },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    customizations: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
    },
    shippingAddress: {
      fullName: { type: String, required: true },
      mobile: { type: String, required: true },
      houseNo: { type: String, required: true },
      street: { type: String, required: true },
      landmark: { type: String, default: '' },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pinCode: { type: String, required: true },
    },
    pricing: {
      subtotal: { type: Number, required: true, min: 0 },
      deliveryFee: { type: Number, required: true, min: 0 },
      taxAmount: { type: Number, required: true, min: 0 },
      discount: { type: Number, required: true, min: 0, default: 0 },
      total: { type: Number, required: true, min: 0 },
    },
    paymentMethod: {
      type: String,
      enum: Object.values(PAYMENT_METHODS),
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUS_VALUES,
      default: PAYMENT_STATUS.PENDING,
    },
    razorpayOrderId: { type: String, default: null },
    razorpayPaymentId: { type: String, default: null },
    status: {
      type: String,
      enum: ORDER_STATUS_VALUES,
      default: ORDER_STATUS.PENDING,
    },
    statusHistory: {
      type: [
        {
          status: {
            type: String,
            enum: ORDER_STATUS_VALUES,
            required: true,
          },
          timestamp: {
            type: Date,
            default: Date.now,
          },
        },
      ],
      default: [],
    },
    idempotencyKey: {
      type: String,
      default: null,
      index: true,
    },
    assignedRider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    deliveryStatus: {
      type: String,
      enum: DELIVERY_STATUS_VALUES,
      default: DELIVERY_STATUS.UNASSIGNED,
      index: true,
    },
    assignedAt: { type: Date, default: null },
    acceptedAt: { type: Date, default: null },
    pickedUpAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

orderSchema.index(
  { assignedRider: 1 },
  {
    unique: true,
    partialFilterExpression: {
      assignedRider: { $type: 'objectId' },
      deliveryStatus: {
        $in: [
          DELIVERY_STATUS.ASSIGNED,
          DELIVERY_STATUS.ACCEPTED,
          DELIVERY_STATUS.PICKED_UP,
          DELIVERY_STATUS.OUT_FOR_DELIVERY,
        ],
      },
    },
  }
);

export const Order = mongoose.model('Order', orderSchema);
export default Order;

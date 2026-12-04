import express from 'express';

import { ROLES } from '../constants/index.js';
import {
  createOrder,
  getOrderById,
  listMyOrders,
  verifyRazorpayPayment,
} from '../controllers/order.controller.js';
import { requireAuthForRole, requireRole } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.js';
import {
  createOrderSchema,
  verifyRazorpaySchema,
} from '../validators/checkout.validators.js';

export const orderRouter = express.Router();

orderRouter.use(requireAuthForRole(ROLES.CUSTOMER), requireRole(ROLES.CUSTOMER));

orderRouter.get('/', listMyOrders);
orderRouter.post('/', validate(createOrderSchema), createOrder);
orderRouter.post('/:id/verify-razorpay', validate(verifyRazorpaySchema), verifyRazorpayPayment);
orderRouter.get('/:id', getOrderById);

export default orderRouter;

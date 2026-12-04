import express from 'express';

import { ROLES } from '../constants/index.js';
import {
  acceptAssignedOrder,
  completeDelivery,
  getRiderDashboard,
  listRiderHistory,
  listRiderOrders,
  markOutForDelivery,
  pickupAssignedOrder,
} from '../controllers/rider.controller.js';
import { requireAuthForRole, requireRole } from '../middlewares/auth.middleware.js';

export const riderRouter = express.Router();

riderRouter.use(requireAuthForRole(ROLES.RIDER), requireRole(ROLES.RIDER));

riderRouter.get('/dashboard', getRiderDashboard);
riderRouter.get('/orders', listRiderOrders);
riderRouter.get('/history', listRiderHistory);
riderRouter.patch('/orders/:id/accept', acceptAssignedOrder);
riderRouter.patch('/orders/:id/pickup', pickupAssignedOrder);
riderRouter.patch('/orders/:id/out-for-delivery', markOutForDelivery);
riderRouter.patch('/orders/:id/deliver', completeDelivery);

export default riderRouter;

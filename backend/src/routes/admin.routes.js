import express from 'express';

import { ROLES } from '../constants/index.js';
import {
  assignOrderToRider,
  createAdminRider,
  getAdminDashboard,
  getAdminOrderById,
  listAdminOrders,
  listAdminRiders,
  updateAdminOrderStatus,
} from '../controllers/admin.controller.js';
import {
  createCategory,
  createFoodItem,
  deleteCategory,
  deleteFoodItem,
  getAdminMenu,
  listAdminCategories,
  updateCategory,
  updateFoodAvailability,
  updateFoodItem,
  uploadMenuImage,
} from '../controllers/menu.controller.js';
import { requireAuthForRole, requireRole } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.js';
import {
  assignRiderSchema,
  createRiderSchema,
  updateOrderStatusSchema,
} from '../validators/admin.validators.js';
import {
  createCategorySchema,
  createFoodItemSchema,
  updateAvailabilitySchema,
  updateCategorySchema,
  updateFoodItemSchema,
  uploadImageSchema,
} from '../validators/menu.validators.js';

export const adminRouter = express.Router();

adminRouter.use(requireAuthForRole(ROLES.ADMIN), requireRole(ROLES.ADMIN));

adminRouter.get('/dashboard', getAdminDashboard);
adminRouter.get('/orders', listAdminOrders);
adminRouter.get('/orders/:id', getAdminOrderById);
adminRouter.patch('/orders/:id/status', validate(updateOrderStatusSchema), updateAdminOrderStatus);
adminRouter.post('/orders/:id/assign-rider', validate(assignRiderSchema), assignOrderToRider);

// Admin Rider Management
adminRouter.get('/riders', listAdminRiders);
adminRouter.post('/riders', validate(createRiderSchema), createAdminRider);

// Admin Menu Management
adminRouter.get('/menu', getAdminMenu);
adminRouter.post('/menu/upload-image', validate(uploadImageSchema), uploadMenuImage);
adminRouter.post('/menu/items', validate(createFoodItemSchema), createFoodItem);
adminRouter.patch('/menu/items/:id', validate(updateFoodItemSchema), updateFoodItem);
adminRouter.patch(
  '/menu/items/:id/availability',
  validate(updateAvailabilitySchema),
  updateFoodAvailability
);
adminRouter.delete('/menu/items/:id', deleteFoodItem);

// Admin Category Management
adminRouter.get('/categories', listAdminCategories);
adminRouter.post('/categories', validate(createCategorySchema), createCategory);
adminRouter.patch('/categories/:id', validate(updateCategorySchema), updateCategory);
adminRouter.delete('/categories/:id', deleteCategory);

export default adminRouter;

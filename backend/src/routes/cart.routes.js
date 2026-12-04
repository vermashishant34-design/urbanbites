import express from 'express';

import { ROLES } from '../constants/index.js';
import {
  addCartItem,
  clearCart,
  getCart,
  removeCartItem,
  updateCartItemQuantity,
} from '../controllers/cart.controller.js';
import { requireAuthForRole, requireRole } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.js';
import {
  addCartItemSchema,
  updateCartItemSchema,
} from '../validators/cart.validators.js';

export const cartRouter = express.Router();

cartRouter.use(requireAuthForRole(ROLES.CUSTOMER), requireRole(ROLES.CUSTOMER));

cartRouter.get('/', getCart);
cartRouter.post('/items', validate(addCartItemSchema), addCartItem);
cartRouter.patch('/items/:cartKey', validate(updateCartItemSchema), updateCartItemQuantity);
cartRouter.delete('/items/:cartKey', removeCartItem);
cartRouter.delete('/', clearCart);

export default cartRouter;

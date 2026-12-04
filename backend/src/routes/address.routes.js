import express from 'express';

import { ROLES } from '../constants/index.js';
import { createAddress, listAddresses } from '../controllers/address.controller.js';
import { requireAuthForRole, requireRole } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.js';
import { addressSchema } from '../validators/checkout.validators.js';

export const addressRouter = express.Router();

addressRouter.use(requireAuthForRole(ROLES.CUSTOMER), requireRole(ROLES.CUSTOMER));

addressRouter.get('/', listAddresses);
addressRouter.post('/', validate(addressSchema), createAddress);

export default addressRouter;

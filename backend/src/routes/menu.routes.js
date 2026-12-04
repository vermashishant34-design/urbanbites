import express from 'express';

import { getPublicDish, getPublicMenu } from '../controllers/menu.controller.js';

export const menuRouter = express.Router();

menuRouter.get('/', getPublicMenu);
menuRouter.get('/:id', getPublicDish);

export default menuRouter;

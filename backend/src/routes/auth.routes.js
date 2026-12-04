import express from 'express';
import rateLimit from 'express-rate-limit';

import { env } from '../config/env.js';
import {
  forgotPassword,
  getCurrentUser,
  login,
  logout,
  refreshSession,
  signup,
} from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.js';
import { loginSchema, signupSchema } from '../validators/auth.validators.js';

export const authRouter = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'test' ? 10000 : 40,
  standardHeaders: true,
  legacyHeaders: false,
});

authRouter.post('/signup', authLimiter, validate(signupSchema), signup);
authRouter.post('/login', authLimiter, validate(loginSchema), login);
authRouter.post('/refresh', authLimiter, refreshSession);
authRouter.post('/logout', logout);
authRouter.post('/forgot-password', authLimiter, forgotPassword);
authRouter.get('/me', requireAuth, getCurrentUser);

export default authRouter;

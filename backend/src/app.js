import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import { env } from './config/env.js';
import { getDatabaseStatus } from './config/db.js';
import { ApiResponse } from './utils/ApiResponse.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { notFound } from './middlewares/notFound.js';
import { verifySameOrigin } from './middlewares/auth.middleware.js';
import { MENU_UPLOADS_DIR } from './controllers/menu.controller.js';
import { addressRouter } from './routes/address.routes.js';
import { adminRouter } from './routes/admin.routes.js';
import { authRouter } from './routes/auth.routes.js';
import { cartRouter } from './routes/cart.routes.js';
import { mediaRouter } from './routes/media.routes.js';
import { menuRouter } from './routes/menu.routes.js';
import { orderRouter } from './routes/order.routes.js';
import { riderRouter } from './routes/rider.routes.js';

export const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

// Security and performance
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (env.CORS_ORIGIN.includes(origin)) return callback(null, true);
      if (!env.isProduction && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(compression());

// Body parsing (allow larger base64 payload specifically for admin menu image uploads)
app.use('/api/v1/admin/menu/upload-image', express.json({ limit: '4mb' }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser(env.COOKIE_SECRET));

// Logging (development only)
if (!env.isProduction) {
  app.use(morgan('dev'));
}

// Health / readiness check. Declared before the rate limiter so monitoring probes
// are never throttled. It sits under /api so the Vite dev proxy forwards it here.
// 200 = ready (MongoDB connected), 503 = not ready (MongoDB unreachable).
app.get('/api/health', (req, res) => {
  const database = getDatabaseStatus();
  const isReady = database.status === 'connected';
  const statusCode = isReady ? 200 : 503;

  res.status(statusCode).json(
    new ApiResponse(
      statusCode,
      {
        status: isReady ? 'ok' : 'degraded',
        service: 'urban-bites-backend',
        environment: env.NODE_ENV,
        uptime: Number(process.uptime().toFixed(2)),
        timestamp: new Date().toISOString(),
        database,
      },
      isReady ? 'Urban Bites API is healthy' : 'Urban Bites API is not ready'
    )
  );
});

// Allow-listed local food & avatar images for /api/ide/v1/text_to_image + uploaded menu images
app.use('/api', mediaRouter);
app.use(
  '/api/uploads/menu',
  express.static(MENU_UPLOADS_DIR, { maxAge: '1d', immutable: false })
);

// Rate limiting & CSRF origin verification apply to all remaining API traffic.
app.use('/api', verifySameOrigin);
app.use(
  '/api',
  rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// Business modules
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/menu', menuRouter);
app.use('/api/v1/cart', cartRouter);
app.use('/api/v1/addresses', addressRouter);
app.use('/api/v1/orders', orderRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1/rider', riderRouter);

// 404 + centralised error handling (must stay last)
app.use(notFound);
app.use(errorHandler);

export default app;

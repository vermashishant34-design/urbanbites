import dotenv from 'dotenv';

dotenv.config();

/**
 * The only module in the backend that reads `process.env`.
 * Every other module must import `env` from here.
 */

const toNumber = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const normalizeOrigin = (value = '') => value.trim().replace(/\/+$/, '');

const toList = (value, fallback) => {
  const source = value && value.trim().length > 0 ? value : fallback;
  return source
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);
};

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';

const config = {
  NODE_ENV,
  isProduction,
  isDevelopment: NODE_ENV === 'development',

  PORT: toNumber(process.env.PORT, 5000),

  // Database
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/urban_bites',

  // Client / CORS
  CLIENT_URL: normalizeOrigin(process.env.CLIENT_URL || 'http://localhost:5173'),
  CORS_ORIGIN: toList(process.env.CORS_ORIGIN, 'http://localhost:5173'),

  // Auth
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || 'dev-access-secret-change-me',
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-me',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  COOKIE_SECRET: process.env.COOKIE_SECRET || 'dev-cookie-secret-change-me',
  COOKIE_DOMAIN: process.env.COOKIE_DOMAIN || '',
  COOKIE_SAME_SITE: (process.env.COOKIE_SAME_SITE || 'lax').trim().toLowerCase(),

  // Rate limiting
  RATE_LIMIT_WINDOW_MS: toNumber(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  RATE_LIMIT_MAX: toNumber(process.env.RATE_LIMIT_MAX, 300),

  // Payments
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || '',
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET || '',
  RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET || '',
};

/**
 * Fail fast on misconfiguration, but only in production: development keeps
 * safe local fallbacks so the stack can boot without a full .env file.
 */
const REQUIRED_IN_PRODUCTION = ['MONGODB_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'COOKIE_SECRET'];

if (isProduction) {
  const missing = REQUIRED_IN_PRODUCTION.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

export const env = Object.freeze(config);

export default env;

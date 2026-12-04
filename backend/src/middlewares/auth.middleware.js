import jwt from 'jsonwebtoken';

import { env } from '../config/env.js';
import { ROLE_COOKIES, ROLE_VALUES, ROLES } from '../constants/index.js';
import { Session } from '../models/session.model.js';
import { User } from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const ACCESS_COOKIE_NAME = ROLE_COOKIES[ROLES.CUSTOMER].access;
export const REFRESH_COOKIE_NAME = ROLE_COOKIES[ROLES.CUSTOMER].refresh;

export function resolveRequestedRole(req, fallback = ROLES.CUSTOMER) {
  const raw =
    req.query?.role ??
    req.headers?.['x-urbanbites-role'] ??
    req.body?.role;

  if (raw === undefined || raw === null || raw === '') {
    return fallback;
  }

  const normalized = String(raw).trim().toLowerCase();
  if (!ROLE_VALUES.includes(normalized)) {
    throw ApiError.badRequest('Invalid session role');
  }
  return normalized;
}

/**
 * Verifies Origin on cookie-authenticated state-changing requests (CSRF defense).
 */
export function verifySameOrigin(req, _res, next) {
  const method = req.method?.toUpperCase();
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    return next();
  }

  const origin = req.headers?.origin;
  if (!origin) {
    return next();
  }

  const allowed =
    env.CORS_ORIGIN.includes(origin) ||
    (!env.isProduction && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin));

  if (!allowed) {
    throw ApiError.forbidden('Cross-origin state-changing request blocked');
  }
  return next();
}

/**
 * Factory creating strict role-scoped authentication middleware.
 * Reads ONLY the cookie belonging to `expectedRole` — never falls back across roles.
 */
export const requireAuthForRole = (expectedRole) =>
  asyncHandler(async (req, _res, next) => {
    const cookieName = ROLE_COOKIES[expectedRole]?.access;
    if (!cookieName) {
      throw ApiError.badRequest('Invalid authentication role');
    }

    const cookieToken = req.cookies?.[cookieName];
    const authHeader = req.headers.authorization;
    const bearerToken =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : null;

    const token = cookieToken || bearerToken;
    if (!token) {
      throw ApiError.unauthorized('Authentication required');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
    } catch {
      throw ApiError.unauthorized('Invalid or expired authentication token');
    }

    if (decoded.role !== expectedRole || decoded.typ !== 'access') {
      throw ApiError.unauthorized('Token does not match the required session role');
    }

    if (decoded.sid) {
      const activeSession = await Session.exists({
        _id: decoded.sid,
        user: decoded.sub,
        role: expectedRole,
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      });
      if (!activeSession) {
        throw ApiError.unauthorized('Session has expired or been revoked');
      }
    }

    const user = await User.findById(decoded.sub);
    if (!user || user.role !== expectedRole) {
      throw ApiError.unauthorized('User account no longer exists or role mismatch');
    }

    req.user = user;
    req.sessionId = decoded.sid || null;
    req.authRole = expectedRole;
    return next();
  });

/**
 * Role-aware `/auth/me` middleware: inspects `?role=` or `X-UrbanBites-Role`
 * (defaulting to `customer` when omitted) and authenticates strictly from that role's cookie.
 */
export const requireAuth = asyncHandler(async (req, res, next) => {
  const expectedRole = resolveRequestedRole(req, ROLES.CUSTOMER);
  return requireAuthForRole(expectedRole)(req, res, next);
});

export const requireRole = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    throw ApiError.unauthorized('Authentication required');
  }
  if (!allowedRoles.includes(req.user.role)) {
    throw ApiError.forbidden('You are not authorized to access this resource');
  }
  return next();
};

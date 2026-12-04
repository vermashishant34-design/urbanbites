import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

import { env } from '../config/env.js';
import { LEGACY_COOKIES, ROLE_COOKIES, ROLES } from '../constants/index.js';
import { resolveRequestedRole } from '../middlewares/auth.middleware.js';
import { Session } from '../models/session.model.js';
import { User } from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const BCRYPT_ROUNDS = 12;
const ACCESS_MAX_AGE_MS = 15 * 60 * 1000;
const REFRESH_REMEMBER_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const REFRESH_SESSION_TTL_MS = 24 * 60 * 60 * 1000;

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function baseCookieOptions() {
  const opts = {
    httpOnly: true,
    sameSite: env.COOKIE_SAME_SITE,
    secure: env.isProduction,
    path: '/',
  };
  if (env.COOKIE_DOMAIN) {
    opts.domain = env.COOKIE_DOMAIN;
  }
  return opts;
}

function signRoleTokens(user, sessionId) {
  const accessToken = jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      sid: String(sessionId),
      typ: 'access',
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN }
  );

  const refreshToken = jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      sid: String(sessionId),
      jti: crypto.randomUUID(),
      typ: 'refresh',
    },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
  );

  return { accessToken, refreshToken };
}

function setRoleAuthCookies(res, role, tokens, rememberMe = true) {
  const cookiePair = ROLE_COOKIES[role];
  if (!cookiePair) {
    throw ApiError.badRequest('Unsupported session role');
  }

  res.cookie(cookiePair.access, tokens.accessToken, {
    ...baseCookieOptions(),
    maxAge: ACCESS_MAX_AGE_MS,
  });

  const refreshOptions = { ...baseCookieOptions() };
  if (rememberMe) {
    refreshOptions.maxAge = REFRESH_REMEMBER_MAX_AGE_MS;
  }
  res.cookie(cookiePair.refresh, tokens.refreshToken, refreshOptions);
}

function clearRoleAuthCookies(res, role) {
  const cookiePair = ROLE_COOKIES[role];
  if (!cookiePair) return;
  res.clearCookie(cookiePair.access, baseCookieOptions());
  res.clearCookie(cookiePair.refresh, baseCookieOptions());
}

function clearLegacyCookies(res) {
  res.clearCookie(LEGACY_COOKIES.access, baseCookieOptions());
  res.clearCookie(LEGACY_COOKIES.refresh, baseCookieOptions());
}

async function createSessionAndTokens(user, req, rememberMe = true) {
  const ttlMs = rememberMe ? REFRESH_REMEMBER_MAX_AGE_MS : REFRESH_SESSION_TTL_MS;
  const sessionId = new mongoose.Types.ObjectId();
  const tokens = signRoleTokens(user, sessionId);

  await Session.create({
    _id: sessionId,
    user: user._id,
    role: user.role,
    refreshTokenHash: hashToken(tokens.refreshToken),
    expiresAt: new Date(Date.now() + ttlMs),
    userAgent: String(req.headers?.['user-agent'] || '').slice(0, 250),
    ipAddress: String(req.ip || '').slice(0, 64),
  });

  return tokens;
}

export const signup = asyncHandler(async (req, res) => {
  const { fullName, email, phone, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({
    fullName,
    email,
    phone,
    passwordHash,
    role: ROLES.CUSTOMER,
  });

  const tokens = await createSessionAndTokens(user, req, true);
  setRoleAuthCookies(res, ROLES.CUSTOMER, tokens, true);

  return res
    .status(201)
    .json(new ApiResponse(201, { user: user.toJSON() }, 'Account created successfully'));
});

export const login = asyncHandler(async (req, res) => {
  const { email, password, rememberMe } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const isValid = await user.comparePassword(password);
  if (!isValid) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const tokens = await createSessionAndTokens(user, req, rememberMe);
  setRoleAuthCookies(res, user.role, tokens, rememberMe);

  return res
    .status(200)
    .json(new ApiResponse(200, { user: user.toJSON() }, 'Logged in successfully'));
});

export const refreshSession = asyncHandler(async (req, res) => {
  const targetRole = resolveRequestedRole(req, ROLES.CUSTOMER);
  const cookiePair = ROLE_COOKIES[targetRole];
  const refreshToken = req.cookies?.[cookiePair.refresh];

  if (!refreshToken) {
    throw ApiError.unauthorized('Session expired. Please log in again.');
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
  } catch {
    clearRoleAuthCookies(res, targetRole);
    throw ApiError.unauthorized('Session expired. Please log in again.');
  }

  if (decoded.role !== targetRole || decoded.typ !== 'refresh' || !decoded.sid) {
    clearRoleAuthCookies(res, targetRole);
    throw ApiError.unauthorized('Invalid refresh token for this session');
  }

  const session = await Session.findById(decoded.sid);
  if (
    !session ||
    session.revokedAt ||
    session.expiresAt <= new Date() ||
    session.role !== targetRole
  ) {
    clearRoleAuthCookies(res, targetRole);
    throw ApiError.unauthorized('Session expired. Please log in again.');
  }

  // Detect refresh-token reuse
  const incomingHash = hashToken(refreshToken);
  if (session.refreshTokenHash !== incomingHash) {
    session.revokedAt = new Date();
    await session.save();
    clearRoleAuthCookies(res, targetRole);
    throw ApiError.unauthorized('Session invalidated due to token reuse. Please log in again.');
  }

  const user = await User.findById(decoded.sub);
  if (!user || user.role !== targetRole) {
    session.revokedAt = new Date();
    await session.save();
    clearRoleAuthCookies(res, targetRole);
    throw ApiError.unauthorized('User account no longer exists');
  }

  // Rotate refresh token
  const tokens = signRoleTokens(user, session._id);
  session.refreshTokenHash = hashToken(tokens.refreshToken);
  session.expiresAt = new Date(Date.now() + REFRESH_REMEMBER_MAX_AGE_MS);
  await session.save();

  setRoleAuthCookies(res, targetRole, tokens, true);

  return res
    .status(200)
    .json(new ApiResponse(200, { user: user.toJSON() }, 'Session refreshed'));
});

export const logout = asyncHandler(async (req, res) => {
  const explicitRole = resolveRequestedRole(req, null);
  const targetRole = explicitRole || ROLES.CUSTOMER;
  const cookiePair = ROLE_COOKIES[targetRole];

  const token =
    req.cookies?.[cookiePair.refresh] || req.cookies?.[cookiePair.access];

  if (token) {
    try {
      const decoded = jwt.decode(token);
      if (decoded?.sid && decoded?.role === targetRole) {
        await Session.updateOne(
          { _id: decoded.sid, role: targetRole, revokedAt: null },
          { $set: { revokedAt: new Date() } }
        );
      }
    } catch {
      // Ignore malformed token on logout; still clear cookies
    }
  }

  clearRoleAuthCookies(res, targetRole);
  if (!explicitRole) {
    clearLegacyCookies(res);
  }

  return res.status(200).json(new ApiResponse(200, null, 'Logged out successfully'));
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(new ApiResponse(200, { user: req.user.toJSON() }, 'Authenticated user fetched'));
});

export const forgotPassword = asyncHandler(async (_req, res) => {
  return res.status(501).json(
    new ApiResponse(
      501,
      { emailConfigured: false },
      'Password reset email delivery is not configured yet'
    )
  );
});

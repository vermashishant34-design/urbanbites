import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { Server } from 'socket.io';

import { env } from '../config/env.js';
import { ROLE_COOKIES, ROLE_VALUES, ROLES } from '../constants/index.js';
import { Order } from '../models/order.model.js';
import { Session } from '../models/session.model.js';
import { User } from '../models/user.model.js';

let io = null;

function parseCookieHeader(cookieHeader = '') {
  const result = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

/**
 * Initialises Socket.IO on the existing HTTP server with JWT cookie/token
 * authentication and per-order room authorization.
 */
export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (env.CORS_ORIGIN.includes(origin)) return callback(null, true);
        if (!env.isProduction && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const requestedRole = String(
        socket.handshake.auth?.role || socket.handshake.query?.role || ROLES.CUSTOMER
      )
        .trim()
        .toLowerCase();

      if (!ROLE_VALUES.includes(requestedRole)) {
        return next(new Error('Invalid socket session role'));
      }

      const cookieName = ROLE_COOKIES[requestedRole].access;
      const cookies = parseCookieHeader(socket.handshake.headers?.cookie);
      const token = cookies[cookieName] || socket.handshake.auth?.token;
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
      if (decoded.role !== requestedRole || decoded.typ !== 'access') {
        return next(new Error('Token does not match requested socket role'));
      }

      if (decoded.sid) {
        const activeSession = await Session.exists({
          _id: decoded.sid,
          user: decoded.sub,
          role: requestedRole,
          revokedAt: null,
          expiresAt: { $gt: new Date() },
        });
        if (!activeSession) {
          return next(new Error('Session has expired or been revoked'));
        }
      }

      const user = await User.findById(decoded.sub);
      if (!user || user.role !== requestedRole) {
        return next(new Error('User account no longer exists or role mismatch'));
      }

      socket.userId = String(user._id);
      socket.userRole = user.role;
      return next();
    } catch {
      return next(new Error('Invalid or expired authentication token'));
    }
  });

  io.on('connection', (socket) => {
    if (socket.userRole === ROLES.CUSTOMER) {
      socket.join(`user:${socket.userId}`);
    } else if (socket.userRole === ROLES.ADMIN) {
      socket.join('admin:orders');
    } else if (socket.userRole === ROLES.RIDER) {
      socket.join(`rider:${socket.userId}`);
    }

    socket.on('order:subscribe', async (orderId) => {
      if (socket.userRole !== ROLES.CUSTOMER) {
        socket.emit('order:error', { message: 'Only customers can subscribe to order tracking' });
        return;
      }
      if (!orderId || !mongoose.isValidObjectId(orderId)) {
        socket.emit('order:error', { message: 'Invalid order ID' });
        return;
      }

      const ownsOrder = await Order.exists({ _id: orderId, user: socket.userId });
      if (!ownsOrder) {
        socket.emit('order:error', { message: 'Order not found or access denied' });
        return;
      }

      socket.join(`order:${orderId}`);
      socket.emit('order:subscribed', { orderId: String(orderId) });
    });

    socket.on('order:unsubscribe', (orderId) => {
      if (orderId) {
        socket.leave(`order:${orderId}`);
      }
    });
  });

  return io;
}

/** Access the shared Socket.IO instance from services/controllers. */
export function getSocket() {
  if (!io) {
    throw new Error('Socket.IO has not been initialised yet');
  }
  return io;
}

/**
 * Emits an order status update strictly to the owning user and order room.
 * Safe no-op when Socket.IO is not initialised (e.g. in unit/supertest runs).
 */
export function emitOrderStatusUpdate(order) {
  if (!io || !order) return;
  const orderId = String(order._id);
  const rider =
    order.assignedRider && typeof order.assignedRider === 'object' && order.assignedRider.fullName
      ? {
          _id: String(order.assignedRider._id),
          fullName: order.assignedRider.fullName,
          phone: order.assignedRider.phone || '',
        }
      : null;
  const payload = {
    orderId,
    orderNumber: order.orderNumber,
    status: order.status,
    statusHistory: order.statusHistory ?? [],
    paymentStatus: order.paymentStatus,
    deliveryStatus: order.deliveryStatus,
    ...(rider ? { assignedRider: rider } : {}),
  };
  io.to(`order:${orderId}`).emit('order:status_updated', payload);
}

/**
 * Notifies authorised restaurant admins about a newly placed order.
 */
export function emitAdminNewOrder(order) {
  if (!io || !order) return;
  io.to('admin:orders').emit('admin:new_order', { order });
}

/**
 * Notifies authorised restaurant admins when an order status changes.
 */
export function emitAdminOrderUpdated(order) {
  if (!io || !order) return;
  io.to('admin:orders').emit('admin:order_updated', { order });
}

/**
 * Broadcasts menu catalog updates (new item, edit, availability, category change)
 * to all connected clients.
 */
export function emitMenuUpdated(meta = {}) {
  if (!io) return;
  io.emit('menu:updated', { ...meta, timestamp: Date.now() });
}

/**
 * Notifies an assigned rider about a new delivery assignment.
 */
export function emitRiderAssigned(riderId, order) {
  if (!io || !riderId || !order) return;
  io.to(`rider:${String(riderId)}`).emit('rider:order_assigned', { order });
}

/**
 * Notifies an assigned rider when their delivery order changes.
 */
export function emitRiderOrderUpdated(riderId, order) {
  if (!io || !riderId || !order) return;
  io.to(`rider:${String(riderId)}`).emit('rider:order_updated', { order });
}

export default initSocket;

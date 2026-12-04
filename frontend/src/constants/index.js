/**
 * Frontend-wide constants. Mirrors the backend contract in
 * `backend/src/constants/index.js` — keep both in sync when values change.
 */

export const ROLES = Object.freeze({
  CUSTOMER: 'customer',
  ADMIN: 'admin',
  RIDER: 'rider',
});

export const ORDER_STATUS = Object.freeze({
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PREPARING: 'preparing',
  READY_FOR_PICKUP: 'ready_for_pickup',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
});

export const PAYMENT_METHODS = Object.freeze({
  RAZORPAY: 'razorpay',
  COD: 'cod',
});

export const DELIVERY_STATUS = Object.freeze({
  UNASSIGNED: 'unassigned',
  ASSIGNED: 'assigned',
  ACCEPTED: 'accepted',
  PICKED_UP: 'picked_up',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
});

export const ROUTES = Object.freeze({
  HOME: '/',
  LOGIN: '/login',
  SIGNUP: '/signup',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  MENU: '/menu',
  FOOD_DETAILS: '/food/:id',
  CART: '/cart',
  CHECKOUT: '/checkout',
  ORDERS: '/orders',
  PROFILE: '/profile',
  ADMIN: '/admin',
  RIDER: '/rider',
});

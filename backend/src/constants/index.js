/**
 * Backend-wide constants shared by models, services and middlewares.
 */

export const ROLES = Object.freeze({
  CUSTOMER: 'customer',
  ADMIN: 'admin',
  RIDER: 'rider',
});

export const ROLE_VALUES = Object.freeze(Object.values(ROLES));

export const ORDER_STATUS = Object.freeze({
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PREPARING: 'preparing',
  READY_FOR_PICKUP: 'ready_for_pickup',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
});

export const ORDER_STATUS_VALUES = Object.freeze(Object.values(ORDER_STATUS));

export const PAYMENT_METHODS = Object.freeze({
  RAZORPAY: 'razorpay',
  COD: 'cod',
});

export const PAYMENT_STATUS = Object.freeze({
  PENDING: 'pending',
  PAID: 'paid',
  FAILED: 'failed',
  REFUNDED: 'refunded',
});

export const PAYMENT_STATUS_VALUES = Object.freeze(Object.values(PAYMENT_STATUS));

export const DELIVERY_STATUS = Object.freeze({
  UNASSIGNED: 'unassigned',
  ASSIGNED: 'assigned',
  ACCEPTED: 'accepted',
  PICKED_UP: 'picked_up',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
});

export const DELIVERY_STATUS_VALUES = Object.freeze(Object.values(DELIVERY_STATUS));

export const ROLE_COOKIES = Object.freeze({
  [ROLES.CUSTOMER]: Object.freeze({
    access: 'ub_customer_access_token',
    refresh: 'ub_customer_refresh_token',
  }),
  [ROLES.ADMIN]: Object.freeze({
    access: 'ub_admin_access_token',
    refresh: 'ub_admin_refresh_token',
  }),
  [ROLES.RIDER]: Object.freeze({
    access: 'ub_rider_access_token',
    refresh: 'ub_rider_refresh_token',
  }),
});

export const LEGACY_COOKIES = Object.freeze({
  access: 'ub_access_token',
  refresh: 'ub_refresh_token',
});

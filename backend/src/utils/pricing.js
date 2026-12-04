/**
 * Authoritative server-side order pricing calculation.
 * Matches Urban Bites free-delivery threshold (orders >= ₹499).
 */
export const FREE_DELIVERY_THRESHOLD = 499;
export const STANDARD_DELIVERY_FEE = 40;
export const TAX_RATE = 0.05;

export function calculateOrderPricing(items = [], discount = 0) {
  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const deliveryFee =
    subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  const taxAmount = Math.round(subtotal * TAX_RATE);
  const safeDiscount = Math.max(0, Math.min(subtotal, discount));
  const total = Math.max(0, subtotal + deliveryFee + taxAmount - safeDiscount);

  return {
    subtotal,
    deliveryFee,
    taxAmount,
    discount: safeDiscount,
    total,
  };
}

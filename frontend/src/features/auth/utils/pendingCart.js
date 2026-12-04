const PENDING_CART_KEY = 'ub_pending_cart_item';

export function savePendingCartItem(item) {
  if (!item?.dishId) return;
  try {
    window.sessionStorage.setItem(
      PENDING_CART_KEY,
      JSON.stringify({
        dishId: item.dishId,
        dishName: item.dishName || '',
        quantity: Math.max(1, Number(item.quantity) || 1),
        customizations: item.customizations ?? null,
      })
    );
  } catch {
    // Ignore storage unavailability
  }
}

export function getPendingCartItem() {
  try {
    const raw = window.sessionStorage.getItem(PENDING_CART_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.dishId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearPendingCartItem() {
  try {
    window.sessionStorage.removeItem(PENDING_CART_KEY);
  } catch {
    // Ignore storage unavailability
  }
}

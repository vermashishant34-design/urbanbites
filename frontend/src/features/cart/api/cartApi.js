import { apiClient } from '../../../lib/axios.js';

export async function fetchCartRequest() {
  const { data } = await apiClient.get('/api/v1/cart');
  return data.data;
}

export async function addCartItemRequest({ dishId, quantity = 1, customizations = null }) {
  const { data } = await apiClient.post('/api/v1/cart/items', {
    dishId,
    quantity,
    customizations,
  });
  return data.data;
}

export async function updateCartItemQuantityRequest({ cartKey, quantity }) {
  const { data } = await apiClient.patch(
    `/api/v1/cart/items/${encodeURIComponent(cartKey)}`,
    { quantity }
  );
  return data.data;
}

export async function removeCartItemRequest(cartKey) {
  const { data } = await apiClient.delete(
    `/api/v1/cart/items/${encodeURIComponent(cartKey)}`
  );
  return data.data;
}

export async function clearCartRequest() {
  const { data } = await apiClient.delete('/api/v1/cart');
  return data.data;
}

import { apiClient } from '../../../lib/axios.js';

export async function fetchRiderDashboardRequest() {
  const { data } = await apiClient.get('/api/v1/rider/dashboard');
  return data.data;
}

export async function fetchRiderOrdersRequest() {
  const { data } = await apiClient.get('/api/v1/rider/orders');
  return data.data;
}

export async function fetchRiderHistoryRequest({ page = 1, limit = 15 } = {}) {
  const { data } = await apiClient.get('/api/v1/rider/history', {
    params: { page, limit },
  });
  return data.data;
}

export async function acceptRiderOrderRequest(id) {
  const { data } = await apiClient.patch(`/api/v1/rider/orders/${encodeURIComponent(id)}/accept`);
  return data.data;
}

export async function pickupRiderOrderRequest(id) {
  const { data } = await apiClient.patch(`/api/v1/rider/orders/${encodeURIComponent(id)}/pickup`);
  return data.data;
}

export async function markRiderOutForDeliveryRequest(id) {
  const { data } = await apiClient.patch(
    `/api/v1/rider/orders/${encodeURIComponent(id)}/out-for-delivery`
  );
  return data.data;
}

export async function completeRiderDeliveryRequest(id) {
  const { data } = await apiClient.patch(`/api/v1/rider/orders/${encodeURIComponent(id)}/deliver`);
  return data.data;
}

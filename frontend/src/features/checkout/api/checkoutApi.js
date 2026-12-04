import { apiClient } from '../../../lib/axios.js';

export async function fetchAddressesRequest() {
  const { data } = await apiClient.get('/api/v1/addresses');
  return data.data;
}

export async function createAddressRequest(payload) {
  const { data } = await apiClient.post('/api/v1/addresses', payload);
  return data.data;
}

export async function placeOrderRequest(payload) {
  const { data } = await apiClient.post('/api/v1/orders', payload);
  return data.data;
}

export async function verifyRazorpayRequest(orderId, payload) {
  const { data } = await apiClient.post(`/api/v1/orders/${orderId}/verify-razorpay`, payload);
  return data.data;
}

export async function fetchOrderByIdRequest(orderId) {
  const { data } = await apiClient.get(`/api/v1/orders/${orderId}`);
  return data.data;
}

export async function fetchMyOrdersRequest(page = 1, limit = 20) {
  const { data } = await apiClient.get('/api/v1/orders', {
    params: { page, limit },
  });
  return data.data;
}

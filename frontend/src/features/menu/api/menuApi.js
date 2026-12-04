import { apiClient } from '../../../lib/axios.js';

export async function fetchPublicMenuRequest() {
  const { data } = await apiClient.get('/api/v1/menu');
  return data.data;
}

export async function fetchPublicDishRequest(id) {
  const { data } = await apiClient.get(`/api/v1/menu/${encodeURIComponent(id)}`);
  return data.data;
}

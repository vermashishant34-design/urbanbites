import { apiClient } from '../../../lib/axios.js';

export async function fetchAdminDashboardRequest() {
  const { data } = await apiClient.get('/api/v1/admin/dashboard');
  return data.data;
}

export async function fetchAdminOrdersRequest({
  status = 'all',
  search = '',
  date = '',
  page = 1,
  limit = 20,
} = {}) {
  const { data } = await apiClient.get('/api/v1/admin/orders', {
    params: {
      status,
      search: search || undefined,
      date: date || undefined,
      page,
      limit,
    },
  });
  return data.data;
}

export async function fetchAdminOrderByIdRequest(id) {
  const { data } = await apiClient.get(`/api/v1/admin/orders/${id}`);
  return data.data;
}

export async function updateAdminOrderStatusRequest(id, status) {
  const { data } = await apiClient.patch(`/api/v1/admin/orders/${id}/status`, { status });
  return data.data;
}

export async function fetchAdminMenuRequest({
  search = '',
  category = 'all',
  availability = 'all',
  page = 1,
  limit = 20,
} = {}) {
  const { data } = await apiClient.get('/api/v1/admin/menu', {
    params: {
      search: search || undefined,
      category,
      availability,
      page,
      limit,
    },
  });
  return data.data;
}

export async function uploadMenuImageRequest({ filename, mimeType, data: imageData }) {
  const { data } = await apiClient.post('/api/v1/admin/menu/upload-image', {
    filename,
    mimeType,
    data: imageData,
  });
  return data.data;
}

export async function createFoodItemRequest(payload) {
  const { data } = await apiClient.post('/api/v1/admin/menu/items', payload);
  return data.data;
}

export async function updateFoodItemRequest(id, payload) {
  const { data } = await apiClient.patch(`/api/v1/admin/menu/items/${encodeURIComponent(id)}`, payload);
  return data.data;
}

export async function updateFoodAvailabilityRequest(id, isAvailable) {
  const { data } = await apiClient.patch(
    `/api/v1/admin/menu/items/${encodeURIComponent(id)}/availability`,
    { isAvailable }
  );
  return data.data;
}

export async function deleteFoodItemRequest(id) {
  const { data } = await apiClient.delete(`/api/v1/admin/menu/items/${encodeURIComponent(id)}`);
  return data.data;
}

export async function fetchAdminCategoriesRequest() {
  const { data } = await apiClient.get('/api/v1/admin/categories');
  return data.data;
}

export async function createCategoryRequest(payload) {
  const { data } = await apiClient.post('/api/v1/admin/categories', payload);
  return data.data;
}

export async function updateCategoryRequest(id, payload) {
  const { data } = await apiClient.patch(`/api/v1/admin/categories/${encodeURIComponent(id)}`, payload);
  return data.data;
}

export async function deleteCategoryRequest(id, reassignTo = '') {
  const { data } = await apiClient.delete(`/api/v1/admin/categories/${encodeURIComponent(id)}`, {
    params: reassignTo ? { reassignTo } : undefined,
  });
  return data.data;
}

export async function fetchAdminRidersRequest({ availableOnly = false } = {}) {
  const { data } = await apiClient.get('/api/v1/admin/riders', {
    params: availableOnly ? { availableOnly: 'true' } : undefined,
  });
  return data.data;
}

export async function createAdminRiderRequest(payload) {
  const { data } = await apiClient.post('/api/v1/admin/riders', payload);
  return data.data;
}

export async function assignOrderToRiderRequest(orderId, riderId) {
  const { data } = await apiClient.post(
    `/api/v1/admin/orders/${encodeURIComponent(orderId)}/assign-rider`,
    { riderId }
  );
  return data.data;
}

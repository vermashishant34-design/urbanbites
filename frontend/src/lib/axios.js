import axios from 'axios';

import { ROLES } from '../constants/index.js';

/**
 * Shared Axios instance for every feature's `api/` layer.
 * Base URL comes from Vite env (import.meta.env), never hardcoded per call.
 */
const prodApiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

export const apiClient = axios.create({
  baseURL: import.meta.env.DEV ? '' : prodApiBaseUrl,
  withCredentials: true,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const inFlightRefresh = new Map();

function resolveRoleFromRequestUrl(url = '') {
  if (url.startsWith('/api/v1/admin')) return ROLES.ADMIN;
  if (url.startsWith('/api/v1/rider')) return ROLES.RIDER;
  if (
    url.startsWith('/api/v1/cart') ||
    url.startsWith('/api/v1/addresses') ||
    url.startsWith('/api/v1/orders')
  ) {
    return ROLES.CUSTOMER;
  }
  return null;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    const status = error?.response?.status;
    const requestUrl = originalRequest?.url || '';

    if (
      status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      requestUrl.startsWith('/api/v1/auth/')
    ) {
      return Promise.reject(error);
    }

    const role = resolveRoleFromRequestUrl(requestUrl);
    if (!role) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      let refreshPromise = inFlightRefresh.get(role);
      if (!refreshPromise) {
        refreshPromise = apiClient
          .post('/api/v1/auth/refresh', null, { params: { role } })
          .finally(() => {
            inFlightRefresh.delete(role);
          });
        inFlightRefresh.set(role, refreshPromise);
      }
      await refreshPromise;
      return apiClient(originalRequest);
    } catch (refreshError) {
      return Promise.reject(refreshError);
    }
  }
);

export default apiClient;

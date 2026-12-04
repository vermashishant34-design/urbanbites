import { ROLES } from '../../../constants/index.js';
import { apiClient } from '../../../lib/axios.js';

export function getPanelRoleFromPath(pathname) {
  const path =
    pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
  if (path === '/admin' || path.startsWith('/admin/')) return ROLES.ADMIN;
  if (path === '/rider' || path.startsWith('/rider/')) return ROLES.RIDER;
  return ROLES.CUSTOMER;
}

export async function signupRequest(payload) {
  const { data } = await apiClient.post('/api/v1/auth/signup', payload);
  return data.data;
}

export async function loginRequest(payload) {
  const { data } = await apiClient.post('/api/v1/auth/login', payload);
  return data.data;
}

export async function logoutRequest(role = getPanelRoleFromPath()) {
  await apiClient.post('/api/v1/auth/logout', null, {
    params: { role },
  });
}

export async function getMeRequest(role = getPanelRoleFromPath()) {
  const { data } = await apiClient.get('/api/v1/auth/me', {
    params: { role },
  });
  return data.data;
}

export async function refreshSessionRequest(role = getPanelRoleFromPath()) {
  const { data } = await apiClient.post('/api/v1/auth/refresh', null, {
    params: { role },
  });
  return data.data;
}

export function extractApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error?.response) {
    return 'Unable to reach the server. Please make sure the backend API and MongoDB are running.';
  }

  const { status, data: resData } = error.response;

  if (Array.isArray(resData?.errors) && resData.errors.length > 0) {
    const first = resData.errors[0];
    if (typeof first === 'string') return first;
    if (first?.message) return first.message;
  }

  if (typeof resData?.message === 'string' && resData.message) {
    return resData.message;
  }

  if (status === 401) return 'Authentication required. Please check your credentials.';
  if (status === 403) return 'You do not have permission to perform this action.';
  if (status === 404) return 'Requested service endpoint was not found.';
  if (status >= 500) return 'Server error occurred. Please try again later.';

  return fallback;
}

import { io } from 'socket.io-client';

import { ROLES } from '../constants/index.js';
import { getPanelRoleFromPath } from '../features/auth/api/authApi.js';

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL !== undefined
    ? import.meta.env.VITE_SOCKET_URL.trim().replace(/\/+$/, '')
    : import.meta.env.DEV
      ? 'http://localhost:5000'
      : undefined;

/**
 * Creates a Socket.IO client for real-time order and delivery updates.
 * Sends the panel's role in the handshake so the backend authenticates
 * strictly with that role's HttpOnly cookie.
 */
export function createSocket({ role, auth, ...options } = {}) {
  const targetRole = role || getPanelRoleFromPath() || ROLES.CUSTOMER;
  return io(SOCKET_URL, {
    withCredentials: true,
    autoConnect: false,
    auth: {
      role: targetRole,
      ...(auth ?? {}),
    },
    ...options,
  });
}

export default createSocket;

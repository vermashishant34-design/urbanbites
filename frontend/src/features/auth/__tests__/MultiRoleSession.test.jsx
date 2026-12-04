// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ROLES } from '../../../constants/index.js';
import * as authApi from '../api/authApi.js';
import { AuthProvider, useAuth } from '../context/AuthContext.jsx';

vi.mock('../api/authApi.js', async () => {
  const actual = await vi.importActual('../api/authApi.js');
  return {
    ...actual,
    getMeRequest: vi.fn(),
    refreshSessionRequest: vi.fn(),
    logoutRequest: vi.fn(),
  };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function SessionBadge({ label }) {
  const { user, isLoading, logout } = useAuth();
  if (isLoading) return <div>{label}:loading</div>;
  return (
    <div>
      <span>{label}:{user ? `${user.role}:${user.email}` : 'anon'}</span>
      <button type="button" onClick={logout}>
        {label}-logout
      </button>
    </div>
  );
}

describe('Frontend Independent Multi-Role Session Isolation', () => {
  it('maps panel paths to distinct session roles', () => {
    expect(authApi.getPanelRoleFromPath('/')).toBe(ROLES.CUSTOMER);
    expect(authApi.getPanelRoleFromPath('/menu')).toBe(ROLES.CUSTOMER);
    expect(authApi.getPanelRoleFromPath('/admin')).toBe(ROLES.ADMIN);
    expect(authApi.getPanelRoleFromPath('/admin/orders')).toBe(ROLES.ADMIN);
    expect(authApi.getPanelRoleFromPath('/rider')).toBe(ROLES.RIDER);
    expect(authApi.getPanelRoleFromPath('/rider/history')).toBe(ROLES.RIDER);
  });

  it('hydrates Customer, Admin, and Rider tabs independently without overwriting each other', async () => {
    authApi.getMeRequest.mockImplementation(async (role) => {
      if (role === ROLES.ADMIN) {
        return { user: { _id: 'a1', role: ROLES.ADMIN, email: 'admin@ub.test' } };
      }
      if (role === ROLES.RIDER) {
        return { user: { _id: 'r1', role: ROLES.RIDER, email: 'rider@ub.test' } };
      }
      return { user: { _id: 'c1', role: ROLES.CUSTOMER, email: 'cust@ub.test' } };
    });

    render(
      <>
        <AuthProvider panelRole={ROLES.ADMIN}>
          <SessionBadge label="tab-admin" />
        </AuthProvider>
        <AuthProvider panelRole={ROLES.CUSTOMER}>
          <SessionBadge label="tab-customer" />
        </AuthProvider>
        <AuthProvider panelRole={ROLES.RIDER}>
          <SessionBadge label="tab-rider" />
        </AuthProvider>
      </>
    );

    await waitFor(() => {
      expect(screen.getByText('tab-admin:admin:admin@ub.test')).toBeTruthy();
      expect(screen.getByText('tab-customer:customer:cust@ub.test')).toBeTruthy();
      expect(screen.getByText('tab-rider:rider:rider@ub.test')).toBeTruthy();
    });

    expect(authApi.getMeRequest).toHaveBeenCalledWith(ROLES.ADMIN);
    expect(authApi.getMeRequest).toHaveBeenCalledWith(ROLES.CUSTOMER);
    expect(authApi.getMeRequest).toHaveBeenCalledWith(ROLES.RIDER);

    // Logging out Admin calls logoutRequest('admin') and leaves Customer & Rider intact
    authApi.logoutRequest.mockResolvedValueOnce(undefined);
    screen.getByRole('button', { name: 'tab-admin-logout' }).click();

    await waitFor(() => {
      expect(screen.getByText('tab-admin:anon')).toBeTruthy();
    });
    expect(authApi.logoutRequest).toHaveBeenCalledWith(ROLES.ADMIN);
    expect(screen.getByText('tab-customer:customer:cust@ub.test')).toBeTruthy();
    expect(screen.getByText('tab-rider:rider:rider@ub.test')).toBeTruthy();
  });
});

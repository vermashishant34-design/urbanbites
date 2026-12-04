// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as authApi from '../api/authApi.js';
import { AuthProvider, useAuth } from '../context/AuthContext.jsx';

vi.mock('../api/authApi.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getMeRequest: vi.fn(),
    refreshSessionRequest: vi.fn(),
  };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function AuthProbe() {
  const { user, isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <p>loading</p>;
  return (
    <div>
      <p data-testid="auth-state">{isAuthenticated ? 'authenticated' : 'guest'}</p>
      <p data-testid="auth-email">{user?.email || 'none'}</p>
    </div>
  );
}

describe('AuthContext initialization & error differentiation', () => {
  it('treats 401 on /me and 401 on /refresh (missing cookie) as logged-out guest without looping', async () => {
    authApi.getMeRequest.mockRejectedValue({ response: { status: 401 } });
    authApi.refreshSessionRequest.mockRejectedValue({ response: { status: 401 } });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-state').textContent).toBe('guest');
    });

    expect(screen.getByTestId('auth-email').textContent).toBe('none');
    expect(authApi.getMeRequest).toHaveBeenCalledTimes(1);
    expect(authApi.refreshSessionRequest).toHaveBeenCalledTimes(1);
  });

  it('restores authenticated session via POST /api/v1/auth/refresh when /me returns 401', async () => {
    authApi.getMeRequest.mockRejectedValue({ response: { status: 401 } });
    authApi.refreshSessionRequest.mockResolvedValue({
      user: { _id: 'u1', fullName: 'Aarav Sharma', email: 'aarav@urbanbites.com' },
    });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-state').textContent).toBe('authenticated');
    });

    expect(screen.getByTestId('auth-email').textContent).toBe('aarav@urbanbites.com');
    expect(authApi.getMeRequest).toHaveBeenCalledTimes(1);
    expect(authApi.refreshSessionRequest).toHaveBeenCalledTimes(1);
  });

  it('skips refresh and treats user as guest when /me fails with a network error', async () => {
    authApi.getMeRequest.mockRejectedValue(new Error('Network Error'));

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-state').textContent).toBe('guest');
    });

    expect(authApi.getMeRequest).toHaveBeenCalledTimes(1);
    expect(authApi.refreshSessionRequest).not.toHaveBeenCalled();
  });

  it('differentiates network failures from HTTP 401, 403, 404, and 500 responses', () => {
    expect(authApi.extractApiErrorMessage(new Error('Network Error'))).toContain(
      'Unable to reach the server'
    );
    expect(
      authApi.extractApiErrorMessage({
        response: { status: 401, data: { message: 'Invalid email or password' } },
      })
    ).toBe('Invalid email or password');
    expect(authApi.extractApiErrorMessage({ response: { status: 401, data: {} } })).toBe(
      'Authentication required. Please check your credentials.'
    );
    expect(authApi.extractApiErrorMessage({ response: { status: 403, data: {} } })).toBe(
      'You do not have permission to perform this action.'
    );
    expect(authApi.extractApiErrorMessage({ response: { status: 404, data: {} } })).toBe(
      'Requested service endpoint was not found.'
    );
    expect(authApi.extractApiErrorMessage({ response: { status: 500, data: {} } })).toBe(
      'Server error occurred. Please try again later.'
    );
  });
});

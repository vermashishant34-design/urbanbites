import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import {
  getMeRequest,
  getPanelRoleFromPath,
  loginRequest,
  logoutRequest,
  refreshSessionRequest,
  signupRequest,
} from '../api/authApi.js';

const AuthContext = createContext(null);

const NOOP_AUTH = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  signup: async () => null,
  login: async () => null,
  logout: async () => {},
};

export function AuthProvider({
  children,
  initialUser = null,
  skipInitialFetch = false,
  panelRole = null,
}) {
  const [user, setUser] = useState(initialUser);
  const [isLoading, setIsLoading] = useState(!skipInitialFetch && !initialUser);

  useEffect(() => {
    if (skipInitialFetch || initialUser) {
      setIsLoading(false);
      return undefined;
    }

    let active = true;
    const targetRole = panelRole || getPanelRoleFromPath();

    async function hydrateSession() {
      try {
        const data = await getMeRequest(targetRole);
        if (active) setUser(data.user ?? null);
      } catch (meError) {
        if (meError?.response?.status === 401) {
          try {
            const refreshed = await refreshSessionRequest(targetRole);
            if (active) setUser(refreshed.user ?? null);
          } catch {
            if (active) setUser(null);
          }
        } else if (active) {
          setUser(null);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    hydrateSession();

    return () => {
      active = false;
    };
  }, [initialUser, skipInitialFetch, panelRole]);

  const signup = useCallback(async (payload) => {
    const data = await signupRequest(payload);
    setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(async (payload) => {
    const data = await loginRequest(payload);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    const targetRole = user?.role || panelRole || getPanelRoleFromPath();
    try {
      await logoutRequest(targetRole);
    } finally {
      setUser(null);
    }
  }, [user?.role, panelRole]);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      signup,
      login,
      logout,
    }),
    [user, isLoading, signup, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext) ?? NOOP_AUTH;
}

export default AuthContext;

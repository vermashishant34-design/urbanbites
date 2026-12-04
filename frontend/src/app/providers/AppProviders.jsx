import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';

import { AuthProvider } from '../../features/auth/context/AuthContext.jsx';
import { queryClient } from '../../lib/queryClient.js';

/**
 * Global provider composition. Router, Query and (later) Auth/Socket providers
 * are layered here so `main.jsx` stays a thin entry point.
 */
export function AppProviders({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>{children}</BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default AppProviders;

import { QueryClient } from '@tanstack/react-query';

/**
 * Single TanStack Query client for the whole app.
 * Defaults kept intentionally conservative; features override per query as needed.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
    mutations: {
      retry: 0,
    },
  },
});

export default queryClient;

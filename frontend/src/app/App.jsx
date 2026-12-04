import { AppRouter } from './router/AppRouter.jsx';

/**
 * Application shell. Providers (query, router) are layered in
 * `main.jsx` → `AppProviders`; this component only owns the route tree.
 */
export default function App() {
  return <AppRouter />;
}

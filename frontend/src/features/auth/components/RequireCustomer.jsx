import { Navigate } from 'react-router-dom';

import { ROLES, ROUTES } from '../../../constants/index.js';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Guards customer-only routes (`/cart`, `/checkout`, `/profile`, `/orders/*`).
 * Redirects authenticated administrators to `/admin` so admin sessions never
 * receive customer privileges or access customer-only pages.
 */
export function RequireCustomer({ children }) {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-cream">
        <p className="text-sm text-ink-muted">Verifying session...</p>
      </div>
    );
  }

  if (isAuthenticated && user?.role === ROLES.ADMIN) {
    return <Navigate to={ROUTES.ADMIN} replace />;
  }

  if (isAuthenticated && user?.role === ROLES.RIDER) {
    return <Navigate to={ROUTES.RIDER} replace />;
  }

  if (isAuthenticated && user?.role && user.role !== ROLES.CUSTOMER) {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  return children;
}

export default RequireCustomer;

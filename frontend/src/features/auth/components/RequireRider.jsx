import { Bike } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';

import { Button } from '../../../components/ui/Button.jsx';
import { Container } from '../../../components/ui/Container.jsx';
import { ROLES, ROUTES } from '../../../constants/index.js';
import { useAuth } from '../context/AuthContext.jsx';

export function RequireRider({ children }) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream">
        <p className="text-sm text-ink-muted">Verifying delivery staff access...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={ROUTES.LOGIN}
        replace
        state={{
          from: location,
          portal: 'rider',
          message: 'Log in as a Rider to access your delivery dashboard and assigned orders.',
        }}
      />
    );
  }

  if (user?.role !== ROLES.RIDER) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream px-4">
        <Container>
          <div className="card-surface mx-auto max-w-md rounded-2xl bg-white p-8 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
              <Bike className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="mt-4 font-display text-2xl font-bold text-ink">
              Rider Access Required
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              You must be signed in with a delivery staff (rider) account to view this panel.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button as={Link} to={ROUTES.LOGIN} variant="primary" size="md">
                Login
              </Button>
              <Button as={Link} to={ROUTES.HOME} variant="outline-gold" size="md">
                Back to Store
              </Button>
            </div>
          </div>
        </Container>
      </div>
    );
  }

  return children;
}

export default RequireRider;

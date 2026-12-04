import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '../../../components/ui/Button.jsx';
import { Container } from '../../../components/ui/Container.jsx';
import { ROLES, ROUTES } from '../../../constants/index.js';
import { useAuth } from '../context/AuthContext.jsx';

export function RequireAdmin({ children }) {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream">
        <p className="text-sm text-ink-muted">Verifying administrator access...</p>
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== ROLES.ADMIN) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream px-4">
        <Container>
          <div className="card-surface mx-auto max-w-md rounded-2xl bg-white p-8 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-700">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="mt-4 font-display text-2xl font-bold text-ink">
              Admin Access Required
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              You must be signed in with a restaurant administrator account to view this panel.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button
                as={Link}
                to={ROUTES.LOGIN}
                state={{
                  portal: 'admin',
                  message: 'Log in as Restaurant Admin to access the Admin Portal.',
                }}
                variant="primary"
                size="md"
              >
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

export default RequireAdmin;

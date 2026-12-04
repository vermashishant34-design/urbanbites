import { ArrowLeft, MailWarning } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '../../components/ui/Button.jsx';
import { Container } from '../../components/ui/Container.jsx';
import { ROUTES } from '../../constants/index.js';

/**
 * Honest Forgot Password page: email delivery is not configured yet, so it
 * informs the user clearly rather than faking a sent-email confirmation.
 */
export function ForgotPasswordPage() {
  return (
    <section className="page-leaf-edge bg-cream py-12 sm:py-16">
      <Container>
        <div className="card-surface mx-auto max-w-md rounded-2xl bg-white p-6 text-center sm:p-8">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold/20 text-brand">
            <MailWarning className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold text-ink sm:text-3xl">
            Password Reset Unavailable
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Automated password-reset email delivery is not configured yet on this server. Please
            contact support at <span className="font-medium text-ink">hello@urbanbites.com</span>{' '}
            if you need help recovering your account.
          </p>
          <Button as={Link} to={ROUTES.LOGIN} variant="primary" size="md" className="mt-6">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Login
          </Button>
        </div>
      </Container>
    </section>
  );
}

export default ForgotPasswordPage;

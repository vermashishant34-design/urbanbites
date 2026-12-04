import { useState } from 'react';
import { ArrowRight, Leaf, Mail } from 'lucide-react';

import { Container } from '../../../components/ui/Container.jsx';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Newsletter signup banner on deep forest green, with a leaf decoration on the
 * right edge.
 */
export function Newsletter() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle'); // 'idle' | 'success' | 'error'
  const [feedback, setFeedback] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = email.trim();

    if (!EMAIL_PATTERN.test(trimmed)) {
      setStatus('error');
      setFeedback('Please enter a valid email address.');
      return;
    }

    setStatus('success');
    setFeedback('Thank you for subscribing! Check your inbox for exclusive offers.');
    setEmail('');
  };

  return (
    <section className="bg-cream py-6 sm:py-8 lg:py-14 xl:py-16">
      <Container>
        <div className="relative flex flex-col items-center gap-4 overflow-hidden rounded-2xl bg-forest px-5 py-5 sm:px-8 sm:py-6 md:flex-row md:items-center md:justify-between md:gap-8 lg:px-10 lg:py-7">
          <div className="flex min-w-0 shrink-0 items-center gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gold">
              <Mail className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-cream sm:text-lg lg:text-xl">
                Subscribe to our Newsletter
              </h2>
              <p className="text-xs text-cream/75 sm:text-sm 2xl:text-[15px]">
                Get updates on new dishes and exclusive offers.
              </p>
            </div>
          </div>

          <div className="w-full md:flex-1">
            <form onSubmit={handleSubmit} noValidate className="flex w-full items-center gap-3">
              <label className="sr-only" htmlFor="newsletter-email">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (status !== 'idle') {
                    setStatus('idle');
                    setFeedback('');
                  }
                }}
                aria-invalid={status === 'error'}
                aria-describedby={feedback ? 'newsletter-feedback' : undefined}
                placeholder="Enter your email address"
                className="min-w-0 flex-1 rounded-full border border-transparent bg-cream px-5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30 2xl:text-[15px]"
              />
              <button
                type="submit"
                className="flex shrink-0 items-center gap-1.5 rounded-full border border-gold bg-brand px-5 py-2.5 text-sm font-semibold text-cream transition-colors hover:bg-brand/90 lg:px-6"
              >
                {status === 'success' ? 'Subscribed' : 'Subscribe'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            {feedback ? (
              <p
                id="newsletter-feedback"
                role={status === 'error' ? 'alert' : 'status'}
                aria-live="polite"
                className={`mt-2 px-2 text-xs font-medium sm:text-sm ${
                  status === 'error' ? 'text-amber-300' : 'text-emerald-200'
                }`}
              >
                {feedback}
              </p>
            ) : null}
          </div>

          {/* Leaf decoration */}
          <span
            className="pointer-events-none absolute -right-4 -top-4 h-24 w-24 rounded-full bg-brand/40 blur-xl"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute -bottom-6 right-10 h-20 w-20 rounded-full bg-gold/20 blur-2xl"
            aria-hidden="true"
          />
          <Leaf
            className="pointer-events-none absolute -right-2 -top-4 h-20 w-20 rotate-[-25deg] text-gold/25"
            aria-hidden="true"
          />
        </div>
      </Container>
    </section>
  );
}

export default Newsletter;

import { Leaf, Mail, MapPin, Phone } from 'lucide-react';

import { Container } from '../ui/Container.jsx';
import { footerLinks } from '../../features/home/data/homeContent.js';

/* lucide-react no longer ships brand glyphs, so the four social icons are
 * inline SVGs sized to match the other icons in the footer. */
const SOCIALS = [
  {
    label: 'Facebook',
    href: '#',
    path: 'M13.5 22v-8h2.7l.4-3.1h-3.1V8.9c0-.9.25-1.5 1.55-1.5h1.65V4.6c-.28-.04-1.25-.13-2.38-.13-2.35 0-3.96 1.43-3.96 4.07v2.3H7.7V14h2.66v8h3.14z',
  },
  {
    label: 'Instagram',
    href: '#',
    path: 'M12 2.2c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23C2.21 15.58 2.2 15.2 2.2 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.21 8.8 2.2 12 2.2zm0 1.8c-3.15 0-3.5.01-4.74.07-.9.04-1.38.19-1.71.32-.43.17-.74.37-1.06.69-.32.32-.52.63-.69 1.06-.13.33-.28.81-.32 1.71C3.21 8.5 3.2 8.85 3.2 12s.01 3.5.07 4.74c.04.9.19 1.38.32 1.71.17.43.37.74.69 1.06.32.32.63.52 1.06.69.33.13.81.28 1.71.32 1.24.06 1.59.07 4.74.07s3.5-.01 4.74-.07c.9-.04 1.38-.19 1.71-.32.43-.17.74-.37 1.06-.69.32-.32.52-.63.69-1.06.13-.33.28-.81.32-1.71.06-1.24.07-1.59.07-4.74s-.01-3.5-.07-4.74c-.04-.9-.19-1.38-.32-1.71a2.9 2.9 0 0 0-.69-1.06 2.9 2.9 0 0 0-1.06-.69c-.33-.13-.81-.28-1.71-.32C15.5 4.01 15.15 4 12 4zm0 3.06a4.94 4.94 0 1 1 0 9.88 4.94 4.94 0 0 1 0-9.88zm0 1.8a3.14 3.14 0 1 0 0 6.28 3.14 3.14 0 0 0 0-6.28zm5.15-2.06a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3z',
  },
  {
    label: 'X',
    href: '#',
    path: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24h-6.66l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
  },
  {
    label: 'YouTube',
    href: '#',
    path: 'M23.5 6.2a3 3 0 0 0-2.12-2.12C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.58A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.12 2.12C4.5 20.5 12 20.5 12 20.5s7.5 0 9.38-.58a3 3 0 0 0 2.12-2.12A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.75 15.5v-7l6 3.5z',
  },
];

const CONTACT_ICONS = { phone: Phone, mail: Mail, mapPin: MapPin };

/**
 * Five-column footer on charcoal, with a handwritten gold "Taste the
 * difference!" script in the last column.
 */
export function SiteFooter() {
  return (
    <footer id="footer" className="w-full bg-charcoal text-cream-text">
      <Container className="py-10 sm:py-12 lg:py-14">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-cream/10 text-cream ring-1 ring-cream/20">
                <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
                  <path
                    d="M12 2c-1.2 2.4-2 4.8-2 7a4 4 0 0 0 8 0c0-2.2-.8-4.6-2-7"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M6 21c1.5-3 3.5-5 6-5s4.5 2 6 5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span className="font-display text-xl font-bold">Urban Bites</span>
            </div>
            <p className="mt-3 text-sm text-cream-muted 2xl:text-[15px]">Good Food. Good Mood.</p>
            <div className="mt-4 flex gap-2.5">
              {SOCIALS.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  aria-label={item.label}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-cream/25 text-cream-muted transition-colors hover:border-gold hover:text-gold"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                    <path d={item.path} />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <nav aria-label="Quick links">
            <h2 className="text-sm font-semibold text-cream-text 2xl:text-[15px]">Quick Links</h2>
            <ul className="mt-3 space-y-2">
              {footerLinks.quick.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-sm leading-5 text-cream-muted transition-colors hover:text-gold 2xl:text-[15px]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Support */}
          <nav aria-label="Support">
            <h2 className="text-sm font-semibold text-cream-text 2xl:text-[15px]">Support</h2>
            <ul className="mt-3 space-y-2">
              {footerLinks.support.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-sm leading-5 text-cream-muted transition-colors hover:text-gold 2xl:text-[15px]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact */}
          <div>
            <h2 className="text-sm font-semibold text-cream-text 2xl:text-[15px]">Contact Us</h2>
            <ul className="mt-3 space-y-2.5">
              {footerLinks.contact.map((item) => {
                const Icon = CONTACT_ICONS[item.icon];
                return (
                  <li key={item.value} className="flex items-center gap-2.5 text-sm text-cream-muted 2xl:text-[15px]">
                    {Icon ? <Icon className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" /> : null}
                    <span>{item.value}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Script signature */}
          <div className="flex items-center justify-center lg:justify-end">
            <div className="relative pr-6 text-center lg:text-right">
              <p
                className="whitespace-nowrap font-script text-2xl font-semibold text-gold sm:text-[28px] lg:text-[32px]"
                style={{ transform: 'rotate(-6deg)' }}
              >
                Taste the difference!
              </p>
              <svg
                viewBox="0 0 200 20"
                className="ml-auto mt-1 h-3 w-40 text-gold"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M5 14 Q 60 2, 110 10 T 195 8"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
              <Leaf
                className="absolute right-0 bottom-0 h-5 w-5 rotate-[-25deg] text-gold"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-cream/15 pt-5">
          <p className="text-center text-xs text-cream-muted lg:text-left 2xl:text-sm">
            © 2024 Urban Bites. All rights reserved.
          </p>
        </div>
      </Container>
    </footer>
  );
}

export default SiteFooter;

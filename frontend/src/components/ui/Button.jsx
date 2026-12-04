import { cx } from '../../lib/cx.js';

/**
 * Button variants for the Urban Bites homepage.
 *  - primary      : emerald fill, cream text (main CTAs)
 *  - gold         : gold fill, ink text (promo banner CTA)
 *  - outline-gold : transparent, gold border + gold text (hero secondary)
 */
const VARIANTS = {
  primary: 'bg-brand text-cream shadow-lg shadow-brand/25 hover:bg-brand/90',
  gold: 'bg-gold text-ink shadow-lg shadow-gold/25 hover:bg-gold-hover',
  'outline-gold': 'border border-gold text-gold hover:bg-gold/10',
};

const SIZES = {
  sm: 'px-4 py-2 text-xs',
  md: 'px-6 py-2.5 text-sm',
  lg: 'px-7 py-3 text-sm',
};

/**
 * Renders an <a> when `href` is provided, otherwise a <button>.
 */
export function Button({
  as,
  href,
  type,
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...rest
}) {
  const Tag = as || (href ? 'a' : 'button');

  return (
    <Tag
      href={href}
      type={Tag === 'button' ? type || 'button' : undefined}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 active:scale-[0.97]',
        VARIANTS[variant],
        SIZES[size],
        className
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export default Button;

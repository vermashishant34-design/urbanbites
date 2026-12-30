import { Fragment } from 'react';
import { cx } from '../../lib/cx.js';

/**
 * Eyebrow + title block used by every homepage section.
 *
 * The eyebrow is flanked by short gold lines. The title is Playfair Display;
 * pass `accent` to colour one word brand-green (or gold via `accentTone="gold"`).
 */
export function SectionHeading({
  eyebrow,
  title,
  accent,
  accentTone = 'brand',
  align = 'left',
  className,
}) {
  const centered = align === 'center';
  const words = (title || '').split(' ');
  const accentIndex = accent ? words.indexOf(accent) : -1;

  return (
    <div className={cx('max-w-2xl', centered && 'mx-auto text-center', className)}>
      {eyebrow ? (
        <div className="flex items-center justify-center gap-3">
          <span className="h-px w-8 bg-gold" aria-hidden="true" />
          <p className="text-[13px] font-semibold text-brand">{eyebrow}</p>
          <span className="h-px w-8 bg-gold" aria-hidden="true" />
        </div>
      ) : null}

      <h2 className="mt-3 font-display text-2xl font-bold leading-tight text-ink sm:text-3xl md:text-[clamp(28px,2.4vw,40px)]">
        {words.map((word, i) => (
          <Fragment key={i}>
            {i > 0 ? ' ' : null}
            {i === accentIndex ? (
              <span
                className={cx(
                  'font-semibold',
                  accentTone === 'gold' ? 'text-gold italic' : 'text-brand'
                )}
              >
                {word}
              </span>
            ) : (
              word
            )}
          </Fragment>
        ))}
      </h2>
    </div>
  );
}

export default SectionHeading;

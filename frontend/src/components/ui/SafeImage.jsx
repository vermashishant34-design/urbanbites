import { useState } from 'react';

import { cx } from '../../lib/cx.js';

/**
 * Image wrapper that replaces broken-image icons with a soft cream or dark
 * placeholder block if loading ever fails.
 */
export function SafeImage({
  src,
  alt = '',
  className,
  tone = 'cream',
  fallbackClassName,
  onError,
  ...rest
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        className={cx(
          'flex items-center justify-center',
          tone === 'dark' ? 'bg-[#1D1814] text-cream/40' : 'bg-[#EFE3CE] text-brand/50',
          className,
          fallbackClassName
        )}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={(event) => {
        setFailed(true);
        onError?.(event);
      }}
      {...rest}
    />
  );
}

export default SafeImage;

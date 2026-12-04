import { cx } from '../../lib/cx.js';

/**
 * Shared horizontal rhythm for every page section.
 */
export function Container({ className, children }) {
  return <div className={cx('site-container', className)}>{children}</div>;
}

export default Container;

/**
 * Minimal class-name joiner for conditional class lists.
 * Keeps the UI components dependency-free instead of pulling in `clsx`.
 */
export function cx(...parts) {
  return parts.filter(Boolean).join(' ');
}

export default cx;

export const APP_VERSION = '1.1.0';

/**
 * Compare two semantic version strings (e.g. "1.2.0" vs "1.1.0").
 * Returns true when `target` is strictly newer than `current`.
 */
export function isNewerVersion(target, current = APP_VERSION) {
  const parse = (v) =>
    String(v || '0')
      .replace(/^v/i, '')
      .split('.')
      .map((n) => parseInt(n, 10) || 0);
  const a = parse(target);
  const b = parse(current);
  const len = Math.max(a.length, b.length, 3);
  for (let i = 0; i < len; i += 1) {
    const av = a[i] || 0;
    const bv = b[i] || 0;
    if (av > bv) return true;
    if (av < bv) return false;
  }
  return false;
}

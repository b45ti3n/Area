/**
 * Returns `target` only if it is a path on this site, otherwise `fallback`.
 * Stops ?redirect= from sending users to another website after login
 * (an "open redirect"): "//evil.example" and "/\evil.example" are rejected.
 */
export function safeRedirect(target: unknown, fallback = '/'): string {
  if (typeof target !== 'string' || !target.startsWith('/')) return fallback;
  if (target.startsWith('//') || target.startsWith('/\\')) return fallback;
  return target;
}

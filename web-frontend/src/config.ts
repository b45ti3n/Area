const DEFAULT_API_BASE_URL = 'http://localhost:8080/api/v1';

/**
 * Normalizes the API base URL: falls back to the default when unset or blank,
 * resolves a path such as `/api/v1` against the page's origin, and strips
 * trailing slashes so paths can be appended with `${base}/path`.
 *
 * @param raw The configured value, `VITE_API_BASE_URL`.
 * @param origin Origin a path is resolved against; the page's own by default.
 */
export function resolveApiBaseUrl(
  raw: string | undefined,
  origin: string = window.location.origin,
): string {
  const value = raw?.trim() || DEFAULT_API_BASE_URL;
  return new URL(value, origin).href.replace(/\/+$/, '');
}

export const config = {
  apiBaseUrl: resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL),
} as const;

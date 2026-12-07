const DEFAULT_API_BASE_URL = 'http://localhost:8080';

/**
 * Normalizes the API base URL: falls back to the default when unset or blank,
 * and strips trailing slashes so paths can be appended with `${base}/path`.
 */
export function resolveApiBaseUrl(raw: string | undefined): string {
  const value = raw?.trim();
  if (!value) {
    return DEFAULT_API_BASE_URL;
  }
  return value.replace(/\/+$/, '');
}

export const config = {
  apiBaseUrl: resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL),
} as const;

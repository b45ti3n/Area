/**
 * Light / dark mode. The preference ("light", "dark" or "system") is saved in
 * localStorage; "system" follows the OS setting and its changes. The resolved
 * theme is set as <html data-theme="…">, which switches the color tokens in
 * index.css. index.html applies it before the first paint to avoid a flash.
 */
export const THEME_PREFERENCES = ['light', 'dark', 'system'] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];
export type Theme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'hooked.theme';

const darkQuery = () => window.matchMedia?.('(prefers-color-scheme: dark)');
const listeners = new Set<() => void>();

export function getThemePreference(): ThemePreference {
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  return (THEME_PREFERENCES as readonly string[]).includes(saved ?? '')
    ? (saved as ThemePreference)
    : 'system';
}

export function resolveTheme(preference: ThemePreference): Theme {
  if (preference !== 'system') return preference;
  return darkQuery()?.matches ? 'dark' : 'light';
}

function apply() {
  document.documentElement.dataset.theme = resolveTheme(getThemePreference());
  listeners.forEach((listener) => listener());
}

export function setThemePreference(preference: ThemePreference) {
  localStorage.setItem(THEME_STORAGE_KEY, preference);
  apply();
}

export function subscribeTheme(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Applies the saved theme and follows OS changes. Call once at startup. */
export function initTheme() {
  apply();
  darkQuery()?.addEventListener('change', () => {
    if (getThemePreference() === 'system') apply();
  });
}

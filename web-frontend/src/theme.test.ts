import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getThemePreference,
  initTheme,
  resolveTheme,
  setThemePreference,
} from './theme';

function mockSystemTheme(dark: boolean) {
  window.matchMedia = vi.fn<typeof window.matchMedia>(
    () =>
      ({
        matches: dark,
        addEventListener: () => {},
      }) as unknown as MediaQueryList,
  );
}

describe('theme', () => {
  afterEach(() => {
    // @ts-expect-error jsdom has no matchMedia: restore that.
    delete window.matchMedia;
  });

  it('follows the system by default', () => {
    mockSystemTheme(true);
    expect(getThemePreference()).toBe('system');
    initTheme();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('keeps an explicit choice over the system setting', () => {
    mockSystemTheme(true);
    setThemePreference('light');
    expect(resolveTheme(getThemePreference())).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('ignores an unknown saved value', () => {
    localStorage.setItem('hooked.theme', 'purple');
    expect(getThemePreference()).toBe('system');
  });
});

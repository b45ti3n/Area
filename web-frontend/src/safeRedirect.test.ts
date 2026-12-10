import { describe, expect, it } from 'vitest';
import { safeRedirect } from './safeRedirect';

describe('safeRedirect', () => {
  it('keeps paths on this site', () => {
    expect(safeRedirect('/workflows?tab=2')).toBe('/workflows?tab=2');
  });

  it.each([
    undefined,
    42,
    '',
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
  ])('falls back for %s', (target) => {
    expect(safeRedirect(target)).toBe('/');
  });
});

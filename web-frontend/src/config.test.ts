import { describe, expect, it } from 'vitest';
import { resolveApiBaseUrl } from './config';

describe('resolveApiBaseUrl', () => {
  it('falls back to the default when the variable is unset', () => {
    expect(resolveApiBaseUrl(undefined)).toBe('http://localhost:8080');
  });

  it('falls back to the default when the variable is blank', () => {
    expect(resolveApiBaseUrl('   ')).toBe('http://localhost:8080');
  });

  it('strips trailing slashes', () => {
    expect(resolveApiBaseUrl('https://api.example.com//')).toBe(
      'https://api.example.com',
    );
  });

  it('keeps a path prefix', () => {
    expect(resolveApiBaseUrl('https://example.com/api')).toBe(
      'https://example.com/api',
    );
  });
});

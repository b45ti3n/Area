import { describe, expect, it } from 'vitest';
import { resolveApiBaseUrl } from './config';

const origin = 'https://hooked.example';

describe('resolveApiBaseUrl', () => {
  it('falls back to the local API when the variable is unset', () => {
    expect(resolveApiBaseUrl(undefined, origin)).toBe(
      'http://localhost:8080/api/v1',
    );
  });

  it('falls back to the default when the variable is blank', () => {
    expect(resolveApiBaseUrl('   ', origin)).toBe(
      'http://localhost:8080/api/v1',
    );
  });

  it('resolves a path against the origin', () => {
    expect(resolveApiBaseUrl('/api/v1', origin)).toBe(
      'https://hooked.example/api/v1',
    );
  });

  it('uses the page origin by default', () => {
    expect(resolveApiBaseUrl('/api/v1')).toBe(
      `${window.location.origin}/api/v1`,
    );
  });

  it('strips trailing slashes', () => {
    expect(resolveApiBaseUrl('https://api.example.com//', origin)).toBe(
      'https://api.example.com',
    );
  });

  it('keeps a path prefix', () => {
    expect(resolveApiBaseUrl('https://example.com/api', origin)).toBe(
      'https://example.com/api',
    );
  });
});

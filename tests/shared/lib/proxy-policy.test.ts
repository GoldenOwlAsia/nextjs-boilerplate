import { describe, expect, it } from 'vitest';

import {
  InvalidProxyPathError,
  isCrossOriginWrite,
  resolveProxyTarget,
} from '@/shared/lib/proxy-policy';

const ORIGIN = 'http://localhost:3000';
const BACKEND = 'http://backend:8080/v1';

describe('resolveProxyTarget', () => {
  it('joins the backend base URL with the request path and query', () => {
    const target = resolveProxyTarget(BACKEND, ['trips', '42'], '?page=2', ORIGIN);

    expect(target.toString()).toBe('http://backend:8080/v1/trips/42?page=2');
  });

  it('tolerates a trailing slash on the base URL', () => {
    const target = resolveProxyTarget('http://backend:8080/', ['trips'], '', ORIGIN);

    expect(target.toString()).toBe('http://backend:8080/trips');
  });

  // Segments as Next.js delivers them: already decoded once.
  it.each([['..'], ['.'], ['../admin'], ['..\\admin'], ['a/../../admin']])(
    'refuses the traversal segment %j',
    (segment) => {
      expect(() => resolveProxyTarget(BACKEND, [segment], '', ORIGIN)).toThrow(
        InvalidProxyPathError,
      );
    },
  );

  it.each([
    ['%2e%2e', '/v1/%252e%252e'],
    ['x?admin=1', '/v1/x%3Fadmin%3D1'],
    ['x#y', '/v1/x%23y'],
    ['a/b', '/v1/a%2Fb'],
  ])('keeps the segment %j a single encoded segment', (segment, pathname) => {
    const target = resolveProxyTarget(BACKEND, [segment], '', ORIGIN);

    expect(target.pathname).toBe(pathname);
    expect(target.search).toBe('');
  });

  it('refuses to call the app itself — a misconfigured API_BASE_URL would loop', () => {
    expect(() => resolveProxyTarget(`${ORIGIN}/api`, ['trips'], '', ORIGIN)).toThrow(
      /points back at this app/i,
    );
  });
});

describe('isCrossOriginWrite', () => {
  const check = (method: string, headers: Record<string, string>) =>
    isCrossOriginWrite(method, new Headers(headers));

  it('lets reads through from anywhere', () => {
    expect(check('GET', { 'sec-fetch-site': 'cross-site' })).toBe(false);
  });

  it('trusts Sec-Fetch-Site when the browser sends it', () => {
    expect(check('POST', { 'sec-fetch-site': 'cross-site' })).toBe(true);
    expect(check('POST', { 'sec-fetch-site': 'same-site' })).toBe(true);
    expect(check('POST', { 'sec-fetch-site': 'same-origin' })).toBe(false);
  });

  it('falls back to comparing Origin with the public host', () => {
    expect(check('POST', { origin: 'https://evil.example', host: 'app.example' })).toBe(true);
    expect(check('POST', { origin: 'https://app.example', host: 'app.example' })).toBe(false);
    expect(
      check('POST', {
        origin: 'https://app.example',
        host: 'internal:3000',
        'x-forwarded-host': 'app.example, internal.lb',
      }),
    ).toBe(false);
  });

  it('treats an opaque origin as another origin', () => {
    expect(check('DELETE', { origin: 'null', host: 'app.example' })).toBe(true);
  });

  it('lets server-to-server calls through', () => {
    expect(check('POST', { host: 'app.example' })).toBe(false);
  });
});

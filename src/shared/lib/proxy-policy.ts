/**
 * Security policy of the BFF proxy (`src/app/api/[...path]/route.ts`), kept apart
 * from the handler so it can be tested without a request.
 */

/** The caller sent a path the proxy will not forward: a 400, not a server fault. */
export class InvalidProxyPathError extends Error {
  override readonly name = 'InvalidProxyPathError';
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const hasDotSegment = (segment: string): boolean =>
  segment.split(/[\\/]/).some((part) => part === '.' || part === '..');

/**
 * Builds the backend URL for a proxied request.
 *
 * Next.js passes `segments` already decoded, so `..%2Fadmin` arrives as one
 * segment, `../admin`. Joined as is, it would leave the backend base path, and a
 * decoded `?` or `#` would rewrite the query. Hence: refuse dot segments, then
 * encode each segment again.
 */
export const resolveProxyTarget = (
  backendBaseUrl: string,
  segments: string[],
  search: string,
  requestOrigin: string,
): URL => {
  if (segments.some(hasDotSegment)) {
    throw new InvalidProxyPathError('Path traversal is not allowed');
  }

  const base = backendBaseUrl.replace(/\/+$/, '');
  const target = new URL(`${base}/${segments.map(encodeURIComponent).join('/')}`);

  if (target.origin === requestOrigin) {
    throw new Error(
      `API_BASE_URL (${backendBaseUrl}) points back at this app — the proxy would call itself. ` +
        'Point it at the backend.',
    );
  }

  target.search = search;

  return target;
};

/**
 * CSRF guard. The proxy forwards cookies, so a write started by another origin
 * must not get through.
 *
 * `Sec-Fetch-Site` is set by the browser and cannot be forged by a page. Browsers
 * without it still send `Origin` on writes. A request with neither comes from a
 * server or a CLI, which holds no user cookies to abuse, so it passes.
 */
export const isCrossOriginWrite = (method: string, headers: Headers): boolean => {
  if (SAFE_METHODS.has(method)) return false;

  const fetchSite = headers.get('sec-fetch-site');
  // `same-site` is a sibling subdomain: another app, so not trusted either.
  if (fetchSite) return fetchSite !== 'same-origin' && fetchSite !== 'none';

  const origin = headers.get('origin');
  if (!origin) return false;

  // Behind load balancers `Host` is internal; the public one is forwarded first in the list.
  const forwardedHost = headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwardedHost ?? headers.get('host');

  // An opaque origin ("null") does not parse and counts as cross-origin.
  return !URL.canParse(origin) || new URL(origin).host !== host;
};

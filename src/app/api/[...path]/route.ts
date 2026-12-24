import { type NextRequest } from 'next/server';
import * as Sentry from '@sentry/nextjs';

import { env } from '@/shared/config/env';
import {
  InvalidProxyPathError,
  isCrossOriginWrite,
  resolveProxyTarget,
} from '@/shared/lib/proxy-policy';

/**
 * Backend-for-frontend proxy.
 *
 * The browser talks to `/api/*` and never learns the backend's origin; cookies
 * stay first-party, so there is no CORS and no token in `localStorage`. Server
 * Components skip this hop entirely — they call the backend directly through
 * `getServerApi()`.
 *
 * Deliberately built on `fetch`, not the axios client: this is transport
 * plumbing, and it must not inherit interceptors that reshape errors.
 *
 * What it refuses to forward is decided in `@/shared/lib/proxy-policy`.
 */
export const dynamic = 'force-dynamic';

/** Headers that describe a single hop and must not be forwarded. */
const HOP_BY_HOP = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  // Rewritten by fetch on both sides — forwarding stale values corrupts the body.
  'content-length',
  'content-encoding',
  'host',
]);

const METHODS_WITHOUT_BODY = new Set(['GET', 'HEAD']);

const filterHeaders = (headers: Headers): Headers => {
  const result = new Headers();

  headers.forEach((value, key) => {
    if (!HOP_BY_HOP.has(key.toLowerCase())) result.append(key, value);
  });

  return result;
};

const proxy = async (request: NextRequest, context: RouteContext<'/api/[...path]'>) => {
  if (isCrossOriginWrite(request.method, request.headers)) {
    return Response.json({ message: 'Cross-origin request refused' }, { status: 403 });
  }

  const { path } = await context.params;

  let target: URL;

  try {
    target = resolveProxyTarget(
      env.serverApiBaseUrl,
      path,
      new URL(request.url).search,
      request.nextUrl.origin,
    );
  } catch (error) {
    // Not reported: any visitor can trigger it, and that would burn the Sentry quota.
    if (error instanceof InvalidProxyPathError) {
      return Response.json({ message: 'Invalid path' }, { status: 400 });
    }

    console.error('[api proxy]', error);
    // Handled here, so `onRequestError` never sees it.
    Sentry.captureException(error);

    return Response.json({ message: 'Proxy is misconfigured' }, { status: 500 });
  }

  // Buffered rather than streamed: streaming a request body needs `duplex:
  // 'half'` and rules out retries. Switch to `request.body` if you upload
  // anything large.
  const body = METHODS_WITHOUT_BODY.has(request.method) ? undefined : await request.arrayBuffer();

  try {
    const response = await fetch(target, {
      method: request.method,
      headers: filterHeaders(request.headers),
      // Spread rather than `body: undefined` — `exactOptionalPropertyTypes`
      // treats an explicit undefined as a real value, and `RequestInit.body`
      // does not accept one.
      ...(body === undefined ? {} : { body }),
      redirect: 'manual',
      cache: 'no-store',
    });

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: filterHeaders(response.headers),
    });
  } catch (error) {
    console.error('[api proxy] upstream request failed', error);
    Sentry.captureException(error);

    return Response.json({ message: 'Upstream request failed' }, { status: 502 });
  }
};

export {
  proxy as DELETE,
  proxy as GET,
  proxy as HEAD,
  proxy as PATCH,
  proxy as POST,
  proxy as PUT,
};

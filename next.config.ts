import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs/config';

/**
 * Baseline security headers. These are the ones that are safe to apply blindly;
 * a Content-Security-Policy is deliberately absent because a useful one needs a
 * per-request nonce (see docs/tooling.md) and a wrong one breaks the app in
 * production only.
 */
const securityHeaders = [
  // Stop browsers guessing a response's type — the classic way an uploaded
  // "image" gets executed as a script.
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Don't leak full URLs (which may contain ids or tokens) to other origins.
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Clickjacking. Drop to SAMEORIGIN if you ever embed your own app in a frame.
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  // Two years, subdomains included. Only takes effect over HTTPS.
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

const nextConfig: NextConfig = {
  // Free information about the stack for anyone scanning.
  poweredByHeader: false,

  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

const { SENTRY_AUTH_TOKEN, SENTRY_ORG, SENTRY_PROJECT } = process.env;

/** Source maps are uploaded only when all three are set, normally in the deploy build. */
const canUploadSourceMaps = Boolean(SENTRY_AUTH_TOKEN && SENTRY_ORG && SENTRY_PROJECT);

export default withSentryConfig(nextConfig, {
  ...(SENTRY_AUTH_TOKEN ? { authToken: SENTRY_AUTH_TOKEN } : {}),
  ...(SENTRY_ORG ? { org: SENTRY_ORG } : {}),
  ...(SENTRY_PROJECT ? { project: SENTRY_PROJECT } : {}),
  silent: !process.env.CI,
  telemetry: false,
  sourcemaps: {
    // Without an upload there is nothing to generate maps for, and leftover maps
    // would publish the source code.
    disable: !canUploadSourceMaps,
    deleteSourcemapsAfterUpload: true,
  },
});

/**
 * Declaring env vars explicitly does two things: it documents every variable the
 * app reads, and it lets `process.env.X` typecheck under
 * `noPropertyAccessFromIndexSignature` (a bare index signature would force
 * `process.env['X']`, which Next.js cannot inline at build time).
 *
 * Only `NEXT_PUBLIC_*` variables reach the browser bundle.
 */
declare namespace NodeJS {
  interface ProcessEnv {
    /** Base URL used by the browser. Relative by default, proxied via app/api. */
    readonly NEXT_PUBLIC_API_BASE_URL?: string;
    /** Canonical origin of this app, for metadata and absolute URLs. */
    readonly NEXT_PUBLIC_SITE_URL?: string;
    /** Absolute backend origin used during SSR. Never exposed to the browser. */
    readonly API_BASE_URL?: string;
    /** Sentry DSN. Public by design; unset disables error reporting. */
    readonly NEXT_PUBLIC_SENTRY_DSN?: string;
    /** Environment name shown in Sentry, e.g. `staging`. */
    readonly NEXT_PUBLIC_SENTRY_ENVIRONMENT?: string;
    /** Build only, secret: uploads source maps. Set it in the CI/deploy secrets. */
    readonly SENTRY_AUTH_TOKEN?: string;
    /** Build only: Sentry organization slug. */
    readonly SENTRY_ORG?: string;
    /** Build only: Sentry project slug. */
    readonly SENTRY_PROJECT?: string;
    /** Set by CI providers. */
    readonly CI?: string;
    /** Set by Next.js. */
    readonly NEXT_RUNTIME?: 'nodejs' | 'edge';
  }
}

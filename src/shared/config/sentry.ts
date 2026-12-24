import { type ExhaustiveDataCollection } from '@sentry/nextjs';

import { env } from '@/shared/config/env';

/**
 * What Sentry may collect. SDK v11 collects user info, cookies, headers and
 * request/response bodies unless told otherwise, and this app proxies logins and
 * session cookies, so everything that can carry personal data is off.
 *
 * `ExhaustiveDataCollection` fails the typecheck when an SDK update adds a
 * category. That is intended: decide on it here before it is collected.
 */
const dataCollection = {
  userInfo: false,
  cookies: false,
  httpHeaders: {
    request: { allow: ['accept', 'content-type', 'user-agent'] },
    response: { allow: ['content-type'] },
  },
  httpBodies: [],
  urlQueryParams: false,
  graphQL: { document: true, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
  frameContextLines: 5,
} satisfies ExhaustiveDataCollection;

/**
 * Options shared by the browser (`src/instrumentation-client.ts`) and the server
 * (`src/sentry.server.config.ts`). Without a DSN the SDK is disabled, so a fresh
 * clone, CI and tests send nothing.
 */
export const sentryOptions = {
  enabled: Boolean(env.sentryDsn),
  ...(env.sentryDsn ? { dsn: env.sentryDsn } : {}),
  ...(env.sentryEnvironment ? { environment: env.sentryEnvironment } : {}),
  // Traces are billed by volume. Raise it for low-traffic apps.
  tracesSampleRate: env.isDevelopment ? 1 : 0.1,
  dataCollection,
};

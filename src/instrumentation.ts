import * as Sentry from '@sentry/nextjs';

import { validateEnv } from '@/shared/config/env.validate';

/**
 * Runs once when the server process starts, before the first request.
 * Env validation comes first, so a bad value fails with a readable message.
 */
export async function register() {
  validateEnv();

  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./sentry.server.config');
  }
}

/** Reports errors thrown in Server Components, route handlers and server actions. */
export const onRequestError = Sentry.captureRequestError;

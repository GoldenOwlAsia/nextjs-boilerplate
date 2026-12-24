import * as Sentry from '@sentry/nextjs';

import { sentryOptions } from '@/shared/config/sentry';

/** Loaded by `src/instrumentation.ts` in the Node.js runtime only. */
Sentry.init(sentryOptions);

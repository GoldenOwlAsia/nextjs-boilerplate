import * as Sentry from '@sentry/nextjs';

import { sentryOptions } from '@/shared/config/sentry';

/** Next.js runs this in the browser before the app becomes interactive. */
Sentry.init(sentryOptions);

/** Lets Sentry trace App Router navigations. */
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;

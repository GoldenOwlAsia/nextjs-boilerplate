import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

beforeEach(() => {
  // `env` reads process.env at import time, so each case needs a fresh module.
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

const loadOptions = async () => (await import('@/shared/config/sentry')).sentryOptions;

describe('sentryOptions', () => {
  it('is disabled when the DSN is empty', async () => {
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', '');

    const options = await loadOptions();

    expect(options.enabled).toBe(false);
    expect(options).not.toHaveProperty('dsn');
  });

  it('is enabled when a DSN is set', async () => {
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://key@o1.ingest.sentry.io/1');

    expect(await loadOptions()).toMatchObject({
      enabled: true,
      dsn: 'https://key@o1.ingest.sentry.io/1',
    });
  });

  it('collects no user info, cookies or bodies', async () => {
    const { dataCollection } = await loadOptions();

    expect(dataCollection).toMatchObject({ userInfo: false, cookies: false, httpBodies: [] });
  });
});

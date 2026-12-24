import { expect, test } from '@playwright/test';

test('requests are forwarded under the backend base path', async ({ request }) => {
  const response = await request.get('/api/trips?destination=hue');

  expect(response.status()).toBe(200);
  expect((await response.json()).data.items).toHaveLength(1);
});

for (const path of ['..%2Fadmin', '..%5Cadmin', 'a%2F..%2F..%2Fadmin']) {
  test(`path traversal is refused: ${path}`, async ({ request }) => {
    expect((await request.get(`/api/${path}`)).status()).toBe(400);
  });
}

test('an encoded question mark cannot inject a query', async ({ request }) => {
  const response = await request.get('/api/trips%3Fadmin=1');

  expect(response.status()).toBe(404);
  expect((await response.json()).message).toContain('/v1/trips%3Fadmin%3D1');
});

test('a write started by another site is refused', async ({ request }) => {
  const response = await request.post('/api/trips', {
    headers: { 'Sec-Fetch-Site': 'cross-site' },
    data: { name: 'Forged' },
  });

  expect(response.status()).toBe(403);
});

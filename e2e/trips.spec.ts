import { expect, test } from '@playwright/test';

test('the first page is rendered on the server', async ({ request }) => {
  const html = await (await request.get('/trips?destination=hue')).text();

  expect(html).toContain('Trip to Hue');
});

test('filters and pages live in the URL', async ({ page }) => {
  await page.goto('/trips');

  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByText('Trip to Hanoi')).toBeVisible();

  await page.getByLabel('Destination').first().fill('nang');
  await expect(page).toHaveURL(/destination=nang/);
  await expect(page).not.toHaveURL(/page=2/);
  await expect(page.getByText('Trip to Da Nang')).toBeVisible();
});

test('a backend field error lands on its input, and a valid trip is created', async ({ page }) => {
  await page.goto('/trips?destination=Can+Tho');

  const form = page.getByRole('region', { name: 'New trip' });
  await form.getByLabel('Name').fill('Trip to Hue');
  await form.getByLabel('Destination').fill('Can Tho');
  await form.getByLabel('Start date').fill('2027-07-01');
  await form.getByRole('button', { name: 'Create trip' }).click();
  await expect(form.getByText('Name is taken')).toBeVisible();

  const name = `Mekong ${Date.now()}`;
  await form.getByLabel('Name').fill(name);
  await form.getByRole('button', { name: 'Create trip' }).click();
  await expect(page.getByText(name)).toBeVisible();
});

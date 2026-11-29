import { expect, test } from '@playwright/test';

const previewUrl = process.env.PREVIEW_URL || 'https://spry-bisque-panther-15.hostingersite.com';
const luxorSlug = 'from-hurghada-luxor-day-trip-karnak-temple-valley-of-the-kings';
const luxorPath = `/excursions/${luxorSlug}`;

test.beforeEach(async ({ page }) => {
  // Keep this live-preview check read-only: do not write visitor analytics or consent records.
  await page.route('**/api/visitor/**', (route) => route.fulfill({ status: 204, body: '' }));
});

test('Luxor tour publishes a self-canonical indexable server-rendered page', async ({ page }) => {
  const response = await page.goto(new URL(luxorPath, previewUrl).toString(), {
    waitUntil: 'domcontentloaded',
    timeout: 60_000,
  });
  expect(response?.status()).toBe(200);
  await expect(page.locator('h1').first()).toContainText(/Luxor/i, { timeout: 30_000 });
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    `https://awesomeadventure.tours${luxorPath}`
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /index, follow/i);
});

test('Luxor destination landing page is indexable and self-canonical', async ({ page }) => {
  const destinationPath = '/destinations/luxor';
  const response = await page.goto(new URL(destinationPath, previewUrl).toString(), {
    waitUntil: 'domcontentloaded',
    timeout: 60_000,
  });
  expect(response?.status()).toBe(200);
  await expect(page.locator('h1').first()).toContainText(/Luxor/i, { timeout: 30_000 });
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    `https://awesomeadventure.tours${destinationPath}`
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /index, follow/i);
});

test('Luxor booking route renders directly on the Hostinger preview', async ({ page }) => {
  const response = await page.goto(new URL(`/booking?tour=${luxorSlug}`, previewUrl).toString(), {
    waitUntil: 'domcontentloaded',
    timeout: 60_000,
  });
  expect(response?.status(), 'Booking route should return HTTP 200').toBe(200);
  await expect(page.getByRole('heading', { name: 'Reserve Your Excursion' })).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('body')).toContainText(/booking progress/i);
});

test('Luxor excursion Book This Excursion opens the reservation form', async ({ page }) => {
  const response = await page.goto(new URL(luxorPath, previewUrl).toString(), {
    waitUntil: 'domcontentloaded',
    timeout: 60_000,
  });

  expect(response?.status(), 'Luxor excursion page should return HTTP 200').toBe(200);
  await expect(page.locator('h1').first()).toContainText(/Luxor/i, { timeout: 30_000 });

  const bookingCta = page.getByRole('button', { name: 'Book This Excursion' }).first();
  await expect(bookingCta).toBeVisible({ timeout: 20_000 });
  await expect(bookingCta).toBeEnabled();
  await bookingCta.click();
  await page.waitForTimeout(2_000);
  console.log('Luxor CTA navigation URL:', page.url());
  console.log('Luxor CTA resulting page text:', (await page.locator('body').innerText()).slice(0, 3_000));

  await expect(page).toHaveURL(/\/booking\?tour=/, { timeout: 20_000 });
  await expect(page.getByRole('heading', { name: 'Reserve Your Excursion' })).toBeVisible({ timeout: 20_000 });
});

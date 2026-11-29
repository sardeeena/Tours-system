import { expect, test } from '@playwright/test';

const previewUrl = process.env.PREVIEW_URL || 'https://spry-bisque-panther-15.hostingersite.com';
const luxorPath = '/excursions/from-hurghada-luxor-day-trip-karnak-temple-valley-of-the-kings';

test('Luxor excursion Book This Excursion opens the reservation form', async ({ page }) => {
  const response = await page.goto(new URL(luxorPath, previewUrl).toString(), {
    waitUntil: 'domcontentloaded',
    timeout: 60_000,
  });

  expect(response?.status(), 'Luxor excursion page should return HTTP 200').toBe(200);
  await expect(page.locator('h1').first()).toContainText(/Luxor/i, { timeout: 30_000 });

  const bookingCta = page.getByRole('button', { name: 'Book This Excursion' }).first();
  await expect(bookingCta).toBeVisible({ timeout: 20_000 });
  await bookingCta.click();

  await expect(
    page.getByRole('heading', { name: 'Reserve Your Excursion' })
  ).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('body')).toContainText(/booking progress/i);
});

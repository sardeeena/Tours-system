import { expect, test } from '@playwright/test';

const previewUrl = process.env.PREVIEW_URL || 'https://spry-bisque-panther-15.hostingersite.com';
const luxorSlug = 'from-hurghada-luxor-day-trip-karnak-temple-valley-of-the-kings';
const luxorPath = `/excursions/${luxorSlug}`;

test.beforeEach(async ({ page }) => {
  // Use an ordinary browser UA and block analytics writes; this preview check is read-only.
  await page.setExtraHTTPHeaders({
    'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Accept-Language': 'en-US,en;q=0.9',
  });
  await page.route('**/api/visitor/**', (route) => route.fulfill({ status: 204, body: '' }));
});

test('Luxor detail page is self-canonical and its booking CTA opens the selected reservation', async ({ page }) => {
  const response = await page.goto(new URL(luxorPath, previewUrl).toString(), {
    waitUntil: 'domcontentloaded',
    timeout: 60_000,
  });
  expect(response?.status()).toBe(200);
  await expect(page.locator('h1').first()).toContainText(/Luxor/i, { timeout: 30_000 });
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    new URL(luxorPath, previewUrl).toString()
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /index, follow/i);

  const bookingCta = page.getByRole('button', { name: 'Book This Excursion' }).first();
  await expect(bookingCta).toBeVisible({ timeout: 20_000 });
  await expect(bookingCta).toBeEnabled();
  await bookingCta.click();

  await expect(page).toHaveURL(new RegExp(`/booking\\?tour=${luxorSlug}`), { timeout: 20_000 });
  await expect(page.getByRole('heading', { name: 'Reserve Your Excursion' })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('main').getByRole('heading', { name: /From Hurghada: Luxor Day Trip/ })).toBeVisible();
});

test('Sitemap includes the published Luxor tour and public destination landing page', async ({ page }) => {
  const response = await page.request.get(new URL('/sitemap.xml', previewUrl).toString(), { timeout: 60_000 });
  expect(response.status()).toBe(200);
  const sitemap = await response.text();
  expect(sitemap).toContain(`https://awesomeadventure.tours/excursions/${luxorSlug}`);
  expect(sitemap).toContain('https://awesomeadventure.tours/destinations/luxor');
  expect(sitemap).toContain('https://awesomeadventure.tours/exclusive');
});

test('Luxor destination page is self-canonical and indexable', async ({ page }) => {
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

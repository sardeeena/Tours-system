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

test('Luxor detail page keeps the production canonical on preview and its booking CTA opens the selected reservation', async ({ page }) => {
  const response = await page.goto(new URL(luxorPath, previewUrl).toString(), {
    waitUntil: 'domcontentloaded',
    timeout: 60_000,
  });
  expect(response?.status()).toBe(200);
  expect(response?.headers()['x-robots-tag']).toMatch(/noindex, nofollow/i);
  expect(response?.headers()['cache-control']).toContain('private, no-store');
  expect(response?.headers()['cdn-cache-control']).toBe('no-store');
  expect(response?.headers()['surrogate-control']).toBe('no-store');
  await expect(page.locator('h1').first()).toContainText(/Luxor/i, { timeout: 30_000 });
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    `https://awesomeadventure.tours${luxorPath}`
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex, nofollow/i);

  const bookingCta = page.getByRole('button', { name: 'Book This Excursion' }).first();
  await expect(bookingCta).toBeVisible({ timeout: 20_000 });
  await expect(bookingCta).toBeEnabled();
  await bookingCta.click();

  await expect(page).toHaveURL(new RegExp(`/booking\\?tour=${luxorSlug}`), { timeout: 20_000 });
  await expect(page.getByRole('heading', { name: 'Reserve Your Excursion' })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('aside').filter({ hasText: /Luxor/i }).first()).toBeVisible();
});

test('Sitemap includes the published Luxor tour and public destination landing page', async ({ page }) => {
  const response = await page.request.get(new URL('/sitemap.xml', previewUrl).toString(), { timeout: 60_000 });
  expect(response.status()).toBe(200);
  const sitemap = await response.text();
  expect(sitemap).toContain(`https://awesomeadventure.tours/excursions/${luxorSlug}`);
  expect(sitemap).toContain('https://awesomeadventure.tours/destinations/luxor');
  expect(sitemap).toContain('https://awesomeadventure.tours/exclusive');
});

test('Luxor destination preview keeps the production canonical and stays noindex', async ({ page }) => {
  const destinationPath = '/destinations/luxor';
  const response = await page.goto(new URL(destinationPath, previewUrl).toString(), {
    waitUntil: 'domcontentloaded',
    timeout: 60_000,
  });
  expect(response?.status()).toBe(200);
  expect(response?.headers()['x-robots-tag']).toMatch(/noindex, nofollow/i);
  expect(response?.headers()['cache-control']).toContain('public');
  expect(response?.headers()['cache-control']).toContain('s-maxage=60');
  await expect(page.locator('h1').first()).toContainText(/Luxor/i, { timeout: 30_000 });
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    `https://awesomeadventure.tours${destinationPath}`
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex, nofollow/i);
});

test('guest can complete the review form without administrator privileges', async ({ page }) => {
  await page.route('**/api/reviews/submit', async (route) => {
    const request = route.request();
    const payload = request.postDataJSON();
    expect(request.method()).toBe('POST');
    expect(request.headers()['authorization']).toBeUndefined();
    expect(payload).toMatchObject({
      tourSlug: luxorSlug,
      authorName: 'Preview Guest',
      rating: 5,
      travelerType: 'Couple',
    });
    expect(payload.comment.length).toBeGreaterThanOrEqual(20);
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, status: 'pending', reviewId: 'preview-only-review' }),
    });
  });

  const response = await page.goto(new URL(luxorPath, previewUrl).toString(), {
    waitUntil: 'domcontentloaded',
    timeout: 60_000,
  });
  expect(response?.status()).toBe(200);

  await page.getByRole('tab', { name: 'Reviews' }).click();
  await page.getByRole('button', { name: 'Write a Review' }).click();
  await page.locator('input[placeholder="e.g. Thomas K."]').fill('Preview Guest');
  await page.locator('textarea[placeholder^="Tell us about"]').fill(
    'This is a preview-only guest review used to verify the public submission flow.'
  );
  await page.locator('form .flex.space-x-1 svg').nth(4).click();
  await page.getByRole('button', { name: 'Submit Review' }).click();

  await expect(page.getByText('Thank You for Your Feedback!')).toBeVisible({ timeout: 15_000 });
});

test('live preview guest review endpoint is reachable without administrator authorization', async ({ request }) => {
  // Honeypot submissions are acknowledged before persistence, so this proves
  // the deployed guest route is reachable without writing any review row.
  const response = await request.post(new URL('/api/reviews/submit', previewUrl).toString(), {
    data: { website_url_hp: 'preview-automated-test-bot' },
    timeout: 30_000,
  });
  expect(response.status()).toBe(201);
  await expect(response.json()).resolves.toMatchObject({ success: true, status: 'pending' });
});

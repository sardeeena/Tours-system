import { test, expect } from '@playwright/test';

test('homepage loads and exposes meaningful content', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.status()).toBeLessThan(400);
  await expect(page.locator('body')).not.toBeEmpty();
  await expect(page).toHaveTitle(/Awesome Adventure Tours|Adventure Tours/i);
});

test('core public pages render visible content instead of blank shells', async ({ page }) => {
  const routes = [
    '/excursions',
    '/destinations',
    '/experiences',
    '/blog',
    '/about',
    '/contact',
    '/why-us',
    '/marine-safety',
    '/booking-conditions',
    '/terms',
    '/privacy',
    '/cookie-policy',
    '/cancellation-policy',
    '/exclusive',
    '/support',
  ];

  for (const staticRoute of ['/about', '/contact', '/why-us', '/marine-safety', '/booking-conditions', '/terms', '/privacy', '/cookie-policy', '/cancellation-policy']) {
    expect(routes, `static route ${staticRoute} is covered by the public smoke suite`).toContain(staticRoute);
  }
  expect(new Set(routes).size, 'public smoke route list contains no duplicates').toBe(routes.length);
  expect(routes.length, 'public smoke suite covers the documented public route set').toBe(15);

  for (const route of routes) {
    const response = await page.goto(route);
    expect(response?.status(), route).toBeLessThan(400);
    await expect(page.locator('main').first(), route).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 }).first(), route).toBeVisible();
  }
});

test('Exclusive private-trip catalogue renders with fixed-price-per-trip messaging', async ({ page }) => {
  const response = await page.goto('/exclusive');
  expect(response?.status()).toBeLessThan(400);
  await expect(page.getByRole('heading', { name: /Private boat trips/i })).toBeVisible();
  await expect(page.getByText(/price is for the whole trip, not each person/i)).toBeVisible();
});

test('unpublished Arabic routes fail closed until the managed locale is fully published', async ({ page }) => {
  const response = await page.goto('/ar/destinations/luxor');
  expect(response?.status()).toBe(404);
});

test('not-found route has a rendered page', async ({ page }) => {
  const response = await page.goto('/this-route-should-not-exist-playwright');
  expect(response?.status()).toBeLessThan(500);
  await expect(page.locator('body')).not.toBeEmpty();
  await expect(page.getByRole('heading', { name: "We Couldn't Find That Page" })).toBeVisible();
});


test('header menu stays compact across phone, tablet and laptop widths', async ({ page }) => {
  for (const width of [360, 768, 1024, 1366]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const toggle = page.locator('#mobile-menu-toggle-btn');
    await expect(toggle).toBeVisible();
    await toggle.click();

    const panel = page.locator('#mobile-navigation-menu');
    await expect(panel).toBeVisible();
    const languageSelect = page.getByRole('combobox', { name: 'Choose website language' });
    await expect(languageSelect).toBeVisible();
    await expect(panel.locator('select')).toHaveCount(1);
    await expect(panel.getByText('Select language', { exact: true })).toHaveCount(0);
    const publishedLocalesResponse = await page.request.get('/api/content-translations/locales');
    if (publishedLocalesResponse.ok()) {
      const publishedLocales = await publishedLocalesResponse.json();
      expect(Array.isArray(publishedLocales.locales)).toBe(true);
      expect(publishedLocales.locales).not.toContain('ar');
      await expect(languageSelect.locator('option')).toHaveCount(publishedLocales.locales.length + 1);
    } else {
      // Local Vite smoke runs without production Supabase credentials expose English only.
      await expect(languageSelect.locator('option')).toHaveCount(1);
    }
    await expect(languageSelect.locator('option[value="ar"]')).toHaveCount(0);
    await expect(page.locator('header a[aria-label="Visit the Awesome Adventure Tours blog"]').last()).toBeVisible();
    const bounds = await panel.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.width).toBeLessThanOrEqual(Math.min(width, 420));
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
    expect(bounds!.height).toBeLessThan(900);

    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
  }

  await page.setViewportSize({ width: 1536, height: 900 });
  await page.goto('/');
  await expect(page.locator('#mobile-menu-toggle-btn')).toBeHidden();
  await expect(page.getByRole('combobox', { name: 'Choose website language' })).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Main Navigation' }).getByRole('link', { name: 'Blog' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Main Navigation' })).toBeVisible();
  await expect(page.locator('header').first()).toHaveJSProperty('scrollWidth', await page.locator('header').first().evaluate((element) => element.clientWidth));
});


test('static public pages do not request the live tour catalogue', async ({ page }) => {
  const catalogueRequests: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (/\/rest\/v1\/(?:tours|destinations|categories|tour_categories)(?:\?|$)/.test(url.pathname + url.search)) {
      catalogueRequests.push(url.pathname);
    }
  });

  const response = await page.goto('/about');
  expect(response?.status()).toBeLessThan(400);
  await expect(page.locator('body')).not.toBeEmpty();
  expect(catalogueRequests).toEqual([]);
});


test('tour detail routes remain no-store with or without trailing slashes, including unavailable slugs', async ({ page }) => {
  // Use a unique non-existent slug so the test is independent of mutable
  // Supabase fixtures. The route-level no-store policy must also protect 404
  // responses and remain consistent across trailing-slash variants.
  for (const path of [
    '/excursions/playwright-no-store-cache-regression-test',
    '/excursions/playwright-no-store-cache-regression-test/',
    '/excursions/playwright-no-store-cache-regression-test//',
  ]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    expect(response?.headers()['cache-control']).toContain('private, no-store');
    expect(response?.headers()['cdn-cache-control']).toBe('no-store');
    expect(response?.headers()['surrogate-control']).toBe('no-store');
  }
});


test('header Book Now action opens the excursions catalogue before booking', async ({ page }) => {
  await page.goto('/');
  const bookButton = page.getByRole('button', { name: 'Book Now' }).first();
  await expect(bookButton).toBeVisible();
  await bookButton.click();
  await expect(page).toHaveURL(/\/excursions\/?$/);
  await expect(page.getByRole('heading', { name: /excursions/i }).first()).toBeVisible();
});

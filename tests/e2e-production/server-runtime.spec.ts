import { test, expect } from '@playwright/test';

test('production Express server serves the built public homepage and discovery headers', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page.locator('#root')).not.toBeEmpty();
  expect(response?.headers()['link']).toContain('rel="alternate"');
  expect(response?.headers()['link']).toContain('/llms.txt');
});

test('production private SPA routes carry HTTP noindex directives', async ({ page }) => {
  const response = await page.goto('/admin');
  expect(response?.status()).toBe(200);
  expect(response?.headers()['x-robots-tag']).toContain('noindex');
  expect(response?.headers()['x-robots-tag']).toContain('nofollow');
  await expect(page.locator('#root')).toBeAttached();
});

test('unknown API endpoints return JSON 404 rather than the SPA shell', async ({ request }) => {
  const response = await request.get('/api/__production-smoke-missing__');
  expect(response.status()).toBe(404);
  expect(response.headers()['content-type']).toContain('application/json');
  await expect(response.json()).resolves.toMatchObject({ success: false, error: 'API route not found' });
});

test('guest review endpoint is publicly reachable without admin authorization', async ({ request }) => {
  // Honeypot requests are intentionally acknowledged without persistence. This
  // verifies that the guest endpoint is not behind an administrator-only gate
  // while avoiding any real review row or production data mutation.
  const response = await request.post('/api/reviews/submit', {
    data: { website_url_hp: 'automated-test-bot' },
  });
  expect(response.status()).toBe(201);
  await expect(response.json()).resolves.toMatchObject({ success: true, status: 'pending' });
});

test('production PWA manifest and service worker assets are served', async ({ request }) => {
  const manifestResponse = await request.get('/manifest.webmanifest');
  expect(manifestResponse.status()).toBe(200);
  const manifest = await manifestResponse.json();
  expect(manifest).toHaveProperty('name');
  expect(manifest).toHaveProperty('start_url');

  const workerResponse = await request.get('/sw.js');
  expect(workerResponse.status()).toBe(200);
  expect(workerResponse.headers()['content-type']).toContain('javascript');
});

test('legacy privacy-policy URL permanently redirects to the canonical privacy page and preserves query parameters', async ({ request }) => {
  const response = await request.get('/privacy-policy?source=legacy', { maxRedirects: 0 });
  expect(response.status()).toBe(301);
  expect(response.headers().location).toBe('/privacy?source=legacy');
});

test('public destination SSR responses can be cached briefly at the CDN edge', async ({ request }) => {
  const response = await request.get('/destinations/luxor');
  expect(response.status()).toBe(200);
  const cacheControl = response.headers()['cache-control'] || '';
  expect(cacheControl).toContain('public');
  expect(cacheControl).toContain('s-maxage=60');
});

test('tour detail HTML is never cached by shared intermediaries', async ({ request }) => {
  const response = await request.get('/excursions/from-hurghada-luxor-day-trip-karnak-temple-valley-of-the-kings');
  expect(response.status()).toBe(200);
  expect(response.headers()['cache-control']).toContain('private, no-store');
  expect(response.headers()['cdn-cache-control']).toBe('no-store');
  expect(response.headers()['surrogate-control']).toBe('no-store');
});

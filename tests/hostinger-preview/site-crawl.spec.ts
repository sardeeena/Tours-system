import { expect, test } from '@playwright/test';

const previewUrl = process.env.PREVIEW_URL || process.env.HOSTINGER_PREVIEW_URL || 'https://simple-papayawhip-panther-74.hostingersite.com';

function extractSitemapLocations(xml: string): string[] {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/gi)].map((match) => match[1].trim());
}

test('every sitemap URL returns complete server-rendered HTML', async ({ request }) => {
  test.setTimeout(240_000);
  const sitemapResponse = await request.get(new URL('/sitemap.xml', previewUrl).toString(), { timeout: 30_000 });
  expect(sitemapResponse.status(), 'sitemap should be reachable').toBe(200);

  const locations = extractSitemapLocations(await sitemapResponse.text());
  expect(locations.length, 'sitemap should contain public pages').toBeGreaterThan(10);

  const failures: string[] = [];
  const concurrency = 3;
  for (let offset = 0; offset < locations.length; offset += concurrency) {
    const batch = locations.slice(offset, offset + concurrency);
    const batchResults = await Promise.all(batch.map(async (location) => {
      const path = new URL(location).pathname;
      const url = new URL(path, previewUrl).toString();
      let response = await request.get(url, { timeout: 30_000 });

      // Retry a throttled preview request once; keep concurrency low to avoid crawler bursts.
      if (response.status() === 429) {
        await new Promise((resolve) => setTimeout(resolve, 1_500));
        response = await request.get(url, { timeout: 30_000 });
      }

      const html = await response.text();
      const hasTitle = /<title(?:\s[^>]*)?>[\s\S]*?<\/title>/i.test(html);
      const hasH1 = /<h1(?:\s[^>]*)?>[\s\S]*?<\/h1>/i.test(html);
      const hasRootContent = html.length > 1_000 && /<body(?:\s[^>]*)?>/i.test(html);

      if (response.status() !== 200 || !hasTitle || !hasH1 || !hasRootContent) {
        return `${path}: status=${response.status()}, title=${hasTitle}, h1=${hasH1}, htmlBytes=${html.length}`;
      }
      return null;
    }));
    failures.push(...batchResults.filter((failure): failure is string => failure !== null));
    if (offset + concurrency < locations.length) {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }

  expect(failures, 'sitemap routes must not return blank, missing-title or missing-H1 pages').toEqual([]);
});

test('mobile first-paint hero fallback is removed after the React hero is ready', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.goto(new URL('/', previewUrl).toString(), { waitUntil: 'load', timeout: 30_000 });
  await expect(page.locator('#aat-home-paint-fallback')).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator('main h1').first()).toContainText(/Orange Bay|Giftun/i);
});

test('optimized homepage and destination image assets are served locally', async ({ request }) => {
  const assets = [
    '/images/hero-white-island.webp',
    '/images/logo.webp',
    '/images/destinations/sharm-el-sheikh.webp',
    '/images/destinations/hurghada.webp',
    '/images/destinations/luxor.webp',
    '/images/destinations/cairo.webp',
  ];
  for (const asset of assets) {
    const response = await request.get(new URL(asset, previewUrl).toString(), { timeout: 30_000 });
    expect(response.status(), asset + ' should be served by the Hostinger preview').toBe(200);
    expect(response.headers()['content-type']).toContain('image/webp');
    expect(Number(response.headers()['content-length'] || 0), asset + ' should remain compact').toBeLessThan(180_000);
  }
});

test('server-rendered blog index links every published article in the sitemap', async ({ request }) => {
  const sitemapResponse = await request.get(new URL('/sitemap.xml', previewUrl).toString(), { timeout: 30_000 });
  expect(sitemapResponse.status()).toBe(200);
  const blogUrls = extractSitemapLocations(await sitemapResponse.text())
    .filter((location) => new URL(location).pathname.startsWith('/blog/'));
  expect(blogUrls.length, 'sitemap should expose the published blog catalogue').toBeGreaterThan(0);

  const blogResponse = await request.get(new URL('/blog', previewUrl).toString(), { timeout: 30_000 });
  expect(blogResponse.status()).toBe(200);
  const html = await blogResponse.text();
  const linkedSlugs = new Set(
    [...html.matchAll(/<a\b[^>]*href=["']\/blog\/([^"'?#]+)["']/gi)]
      .map((match) => decodeURIComponent(match[1]))
  );
  const missing = blogUrls
    .map((location) => decodeURIComponent(new URL(location).pathname.slice('/blog/'.length)))
    .filter((slug) => !linkedSlugs.has(slug));

  expect(missing, 'every sitemap article should have an incoming server-rendered anchor link').toEqual([]);
});

test('key public routes hydrate to non-empty visible content', async ({ page }) => {
  const paths = ['/', '/excursions', '/destinations', '/destinations/luxor', '/exclusive', '/blog', '/contact'];

  for (const path of paths) {
    await page.goto(new URL(path, previewUrl).toString(), { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await expect(page.locator('body')).not.toBeEmpty();
    await expect.poll(
      async () => (await page.locator('body').innerText()).trim().length,
      { timeout: 30_000, message: `${path} should hydrate to visible page content` }
    ).toBeGreaterThan(150);
  }
});

import { expect, test } from '@playwright/test';

const previewUrl = process.env.HOSTINGER_PREVIEW_URL ?? 'https://spry-bisque-panther-15.hostingersite.com';

function extractSitemapLocations(xml: string): string[] {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/gi)].map((match) => match[1].trim());
}

test('every sitemap URL returns complete server-rendered HTML', async ({ request }) => {
  const sitemapResponse = await request.get(new URL('/sitemap.xml', previewUrl).toString(), { timeout: 60_000 });
  expect(sitemapResponse.status(), 'sitemap should be reachable').toBe(200);

  const locations = extractSitemapLocations(await sitemapResponse.text());
  expect(locations.length, 'sitemap should contain public pages').toBeGreaterThan(10);

  const failures: string[] = [];
  for (const location of locations) {
    const path = new URL(location).pathname;
    const url = new URL(path, previewUrl).toString();
    let response = await request.get(url, { timeout: 60_000 });

    // The preview edge occasionally throttles crawler-like bursts; retry once after a short pause.
    if (response.status() === 429) {
      await new Promise((resolve) => setTimeout(resolve, 1_500));
      response = await request.get(url, { timeout: 60_000 });
    }

    const html = await response.text();
    const hasTitle = /<title(?:\s[^>]*)?>[\s\S]*?<\/title>/i.test(html);
    const hasH1 = /<h1(?:\s[^>]*)?>[\s\S]*?<\/h1>/i.test(html);
    const hasRootContent = html.length > 1_000 && /<body(?:\s[^>]*)?>/i.test(html);

    if (response.status() !== 200 || !hasTitle || !hasH1 || !hasRootContent) {
      failures.push(`${path}: status=${response.status()}, title=${hasTitle}, h1=${hasH1}, htmlBytes=${html.length}`);
    }

    await new Promise((resolve) => setTimeout(resolve, 2_000));
  }

  expect(failures, 'sitemap routes must not return blank, missing-title or missing-H1 pages').toEqual([]);
});

test('key public routes hydrate to non-empty visible content', async ({ page }) => {
  const paths = ['/', '/excursions', '/destinations', '/destinations/luxor', '/exclusive', '/blog', '/contact'];

  for (const path of paths) {
    await page.goto(new URL(path, previewUrl).toString(), { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await expect(page.locator('body')).not.toBeEmpty();
    const visibleText = (await page.locator('body').innerText()).trim();
    expect(visibleText.length, `${path} should hydrate to visible page content`).toBeGreaterThan(150);
  }
});

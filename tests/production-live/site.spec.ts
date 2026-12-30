import { test, expect } from '@playwright/test';

const LUXOR_SLUG = 'valley-of-the-kings-full-day-tour-in-luxor';
const LUXOR_TITLE = 'Valley of the Kings Full-Day Tour in Luxor';

test('live homepage renders its real heading and the priority hero image', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  const response = await page.goto('/', { waitUntil: 'domcontentloaded' });
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/Awesome Adventure Tours/i);
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();

  const hero = page.locator('section img[fetchpriority="high"]').first();
  await expect(hero).toBeVisible();
  await expect.poll(
    () => hero.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
    { timeout: 35_000 },
  ).toBe(true);

  expect(pageErrors).toEqual([]);
});

test('live Luxor tour card Book action opens the real production booking flow without submitting a booking', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  const response = await page.goto('/excursions', { waitUntil: 'domcontentloaded' });
  expect(response?.status()).toBe(200);

  const luxorCard = page.locator('article').filter({ hasText: LUXOR_TITLE }).first();
  await expect(luxorCard).toBeVisible({ timeout: 45_000 });

  const bookButton = luxorCard.getByRole('button', { name: 'Book', exact: true });
  await expect(bookButton).toBeVisible();
  await Promise.all([
    page.waitForURL(new RegExp('/booking\\?tour=' + LUXOR_SLUG)),
    bookButton.click(),
  ]);

  expect(page.url()).not.toBe('about:blank');
  await expect(page.getByRole('heading', { name: 'Reserve Your Excursion' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'This excursion is unavailable for booking' })).toHaveCount(0);
  await expect(page.getByText(LUXOR_TITLE, { exact: false }).first()).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test('live Luxor detail URL renders the published tour rather than a blank or fallback page', async ({ page }) => {
  const response = await page.goto('/excursions/' + LUXOR_SLUG, { waitUntil: 'domcontentloaded' });
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: /Valley of the Kings Full-Day Tour in Luxor/i }).first()).toBeVisible();
  await expect(page.getByText(/This excursion is unavailable/i)).toHaveCount(0);
});

test('live guest can open the review form without an admin session or submitting test data', async ({ page }) => {
  const response = await page.goto('/excursions/' + LUXOR_SLUG, { waitUntil: 'domcontentloaded' });
  expect(response?.status()).toBe(200);

  const rejectOptional = page.getByRole('button', { name: 'Reject optional', exact: true });
  if (await rejectOptional.isVisible().catch(() => false)) {
    await rejectOptional.click();
  }

  const reviewsTab = page.getByRole('tab', { name: 'Reviews', exact: true });
  await expect(reviewsTab).toBeVisible();
  await reviewsTab.click();
  const reviewsSection = page.locator('#tour-reviews-container');
  await expect(reviewsSection).toBeVisible();
  const writeReview = reviewsSection.getByRole('button', { name: 'Write a Review', exact: true });
  await expect(writeReview).toBeVisible();
  await writeReview.click();

  await expect(page.getByRole('heading', { name: 'Review ' + LUXOR_TITLE })).toBeVisible();
  await expect(page.getByPlaceholder('e.g. Thomas K.')).toBeVisible();
  await expect(page.getByPlaceholder(/Tell us about the boat/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Submit Review', exact: true })).toBeVisible();
  // Intentionally do not submit: this is a read-only production verification.
});

test('release audit verifies the full published blog index and seasickness article canonical', async ({ page }) => {
  test.skip(process.env.PRODUCTION_RELEASE_AUDIT !== 'true' && process.env.GITHUB_EVENT_NAME !== 'pull_request', 'Run on PR validation or after the tested release is deployed');
  test.skip((page.viewportSize()?.width || 0) <= 768, 'Run this metadata audit once on desktop to avoid duplicate production crawl traffic');
  const indexResponse = await page.goto('/blog', { waitUntil: 'domcontentloaded', timeout: 45_000 });
  expect(indexResponse?.status()).toBe(200);
  // The blog index loads its published catalogue asynchronously from Supabase.
  // Wait for hydration/data loading before asserting the full published list; a
  // domcontentloaded snapshot can legitimately contain zero article anchors.
  await expect.poll(
    () => page.locator('a[href^="/blog/"]').count(),
    { timeout: 45_000, intervals: [250, 500, 1_000, 2_000] },
  ).toBeGreaterThanOrEqual(51);
  const blogPaths = await page.locator('a[href^="/blog/"]').evaluateAll((anchors) =>
    anchors.map((anchor) => new URL((anchor as HTMLAnchorElement).href).pathname)
  );
  expect(new Set(blogPaths).size).toBeGreaterThanOrEqual(51);
  expect(blogPaths).toContain('/blog/prevent-seasickness-red-sea-boat-trip');

  const articleUrl = 'https://awesomeadventure.tours/blog/prevent-seasickness-red-sea-boat-trip';
  const articleResponse = await page.goto(articleUrl, { waitUntil: 'domcontentloaded', timeout: 45_000 });
  expect(articleResponse?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1, name: 'How to Prevent Seasickness on a Red Sea Boat Trip' })).toBeVisible();
  expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe(articleUrl);
  const robots = (await page.locator('meta[name="robots"]').getAttribute('content')) || '';
  expect(robots).toMatch(/\bindex\b/i);
  expect(robots).toMatch(/\bfollow\b/i);
});

test('release audit verifies a published destination and current Luxor excursion self-canonicals', async ({ page }) => {
  test.skip(process.env.PRODUCTION_RELEASE_AUDIT !== 'true' && process.env.GITHUB_EVENT_NAME !== 'pull_request', 'Run on PR validation or after the tested release is deployed');
  test.skip((page.viewportSize()?.width || 0) <= 768, 'Run this metadata audit once on desktop to avoid duplicate production crawl traffic');
  const urls = [
    'https://awesomeadventure.tours/destinations/hurghada',
    'https://awesomeadventure.tours/excursions/valley-of-the-kings-full-day-tour-in-luxor',
    'https://awesomeadventure.tours/excursions/from-hurghada-luxor-day-trip-karnak-temple-valley-of-the-kings',
  ];
  for (const url of urls) {
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45_000 });
    expect(response?.status(), url + ' should return HTTP 200').toBe(200);
    expect(await page.locator('link[rel="canonical"]').getAttribute('href'), url + ' should self-canonicalize').toBe(url);
    const robots = (await page.locator('meta[name="robots"]').getAttribute('content')) || '';
    expect(robots).toMatch(/\bindex\b/i);
    expect(robots).toMatch(/\bfollow\b/i);
  }
});


test('release audit verifies the published Hurghada destination and current Luxor excursions are in public indexes', async ({ page }) => {
  test.skip(process.env.PRODUCTION_RELEASE_AUDIT !== 'true' && process.env.GITHUB_EVENT_NAME !== 'pull_request', 'Run on PR validation or after the tested release is deployed');
  test.skip((page.viewportSize()?.width || 0) <= 768, 'Run once on desktop to avoid duplicate production crawl traffic');

  const publishedUrls = [
    'https://awesomeadventure.tours/destinations/hurghada',
    'https://awesomeadventure.tours/excursions/valley-of-the-kings-full-day-tour-in-luxor',
    'https://awesomeadventure.tours/excursions/from-hurghada-luxor-day-trip-karnak-temple-valley-of-the-kings',
  ];
  const sitemapResponse = await page.request.get('https://awesomeadventure.tours/sitemap.xml');
  expect(sitemapResponse.status()).toBe(200);
  const sitemap = await sitemapResponse.text();
  for (const url of publishedUrls) expect(sitemap).toContain('<loc>' + url + '</loc>');

  const destinationResponse = await page.goto('/destinations', { waitUntil: 'domcontentloaded', timeout: 45_000 });
  expect(destinationResponse?.status()).toBe(200);
  const hurghadaDestination = page.getByRole('button', { name: /Explore Hurghada excursions and schedules/i });
  await expect(hurghadaDestination).toBeVisible({ timeout: 45_000 });
  await hurghadaDestination.click();
  await page.waitForURL((url) => url.pathname === '/destinations/hurghada');
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();

  const excursionResponse = await page.goto('/excursions', { waitUntil: 'domcontentloaded', timeout: 45_000 });
  expect(excursionResponse?.status()).toBe(200);
  const luxorTourCard = page.locator('article').filter({ hasText: 'From Hurghada: Luxor Day Trip, Karnak Temple & Valley of the Kings' }).first();
  await expect(luxorTourCard).toBeVisible({ timeout: 45_000 });
  await expect(luxorTourCard.getByRole('button', { name: 'Book', exact: true })).toBeVisible();
});

test('release audit checks the remaining core public routes render and self-canonicalize', async ({ page }) => {
  test.skip(process.env.PRODUCTION_RELEASE_AUDIT !== 'true' && process.env.GITHUB_EVENT_NAME !== 'pull_request', 'Run on PR validation or after the tested release is deployed');
  test.skip((page.viewportSize()?.width || 0) <= 768, 'Run once on desktop to avoid duplicate production crawl traffic');

  const routes = [
    '/about',
    '/contact',
    '/privacy',
    '/terms',
    '/cancellation-policy',
    '/cookie-policy',
    '/marine-safety',
    '/booking-conditions',
    '/exclusive',
    '/destinations',
    '/experiences',
  ];
  for (const route of routes) {
    const response = await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 45_000 });
    expect(response?.status(), route + ' should return HTTP 200').toBe(200);
    await expect(page.getByRole('heading', { level: 1 }).first(), route + ' should render a visible H1').toBeVisible();
    expect(
      await page.locator('link[rel="canonical"]').getAttribute('href'),
      route + ' should self-canonicalize',
    ).toBe('https://awesomeadventure.tours' + route);
  }
});
test('release audit permanently redirects the www host to the preferred non-www origin', async ({ page }) => {
  test.skip(process.env.PRODUCTION_RELEASE_AUDIT !== 'true' && process.env.GITHUB_EVENT_NAME !== 'pull_request', 'Run on PR validation or after the tested release is deployed');
  test.skip((page.viewportSize()?.width || 0) <= 768, 'Run once on desktop to avoid duplicate production crawl traffic');

  const response = await page.request.get('https://www.awesomeadventure.tours/', { maxRedirects: 0, timeout: 30_000 });
  expect(response.status(), 'www hostname should use a permanent redirect').toBe(308);
  expect(response.headers().location).toBe('https://awesomeadventure.tours/');
});

test('release audit verifies key trust and legal pages render on mobile', async ({ page }) => {
  test.skip((page.viewportSize()?.width || 0) > 768, 'Run only on mobile to add coverage without duplicating desktop requests');

  const routes = [
    '/about',
    '/contact',
    '/privacy',
    '/terms',
    '/cancellation-policy',
    '/cookie-policy',
    '/marine-safety',
    '/booking-conditions',
    '/exclusive',
  ];
  for (const route of routes) {
    const response = await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 45_000 });
    expect(response?.status(), route + ' should return HTTP 200 on mobile').toBe(200);
    await expect(page.getByRole('heading', { level: 1 }).first(), route + ' should show its page heading on mobile').toBeVisible();
    expect((await page.locator('body').innerText()).trim().length, route + ' should not render an empty mobile page').toBeGreaterThan(150);
  }
});

test('measures real production Core Web Vitals and image transfer sizes', async ({ page }) => {
  const viewport = page.viewportSize();
  const isMobile = (viewport?.width || 0) <= 768;
  if (isMobile) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditionsByRule', {
      matchedNetworkConditions: [{
        urlPattern: '',
        latency: 150,
        downloadThroughput: 1_600_000 / 8,
        uploadThroughput: 750_000 / 8,
      }],
    });
    await cdp.send('Network.overrideNetworkState', {
      offline: false,
      latency: 150,
      downloadThroughput: 1_600_000 / 8,
      uploadThroughput: 750_000 / 8,
      connectionType: 'cellular3g',
    });
  }

  await page.addInitScript(() => {
    const target = window as typeof window & {
      __productionVitals?: { lcp: number; cls: number; blockingMs: number };
    };
    target.__productionVitals = { lcp: 0, cls: 0, blockingMs: 0 };
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          target.__productionVitals!.lcp = entry.startTime;
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {}
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const shift = entry as PerformanceEntry & { hadRecentInput?: boolean; value?: number };
          if (!shift.hadRecentInput) target.__productionVitals!.cls += shift.value || 0;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {}
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          target.__productionVitals!.blockingMs += Math.max(0, entry.duration - 50);
        }
      }).observe({ type: 'longtask', buffered: true });
    } catch {}
  });

  const imageResponses: Array<{ url: string; status: number; bytes: number }> = [];
  page.on('response', (response) => {
    if (response.request().resourceType() !== 'image') return;
    const headers = response.headers();
    imageResponses.push({
      url: response.url(),
      status: response.status(),
      bytes: Number(headers['content-length'] || 0),
    });
  });

  const response = await page.goto('/', { waitUntil: 'load' });
  expect(response?.status()).toBe(200);
  const hero = page.locator('section img[fetchpriority="high"]').first();
  await expect.poll(
    () => hero.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
    { timeout: 35_000 },
  ).toBe(true);
  await page.waitForTimeout(1200);

  const metrics = await page.evaluate(() => {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const vitals = (window as typeof window & {
      __productionVitals?: { lcp: number; cls: number; blockingMs: number };
    }).__productionVitals || { lcp: 0, cls: 0, blockingMs: 0 };
    const heroImage = document.querySelector('section img[fetchpriority="high"]') as HTMLImageElement | null;
    return {
      ttfbMs: navigation?.responseStart || 0,
      domContentLoadedMs: navigation?.domContentLoadedEventEnd || 0,
      loadEventMs: navigation?.loadEventEnd || 0,
      lcpMs: vitals.lcp,
      cls: Number(vitals.cls.toFixed(4)),
      totalBlockingTimeEstimateMs: Math.round(vitals.blockingMs),
      heroCurrentSrc: heroImage?.currentSrc || '',
      heroNaturalWidth: heroImage?.naturalWidth || 0,
      resourceTransferBytes: performance.getEntriesByType('resource')
        .reduce((total, entry) => total + ((entry as PerformanceResourceTiming).transferSize || 0), 0),
    };
  });

  const heroResponse = imageResponses.find((item) => item.url === metrics.heroCurrentSrc);
  const report = {
    viewport,
    ...metrics,
    heroImageBytes: heroResponse?.bytes || 0,
    imageResponseCount: imageResponses.length,
    failedImageResponses: imageResponses.filter((item) => item.status >= 400).map((item) => ({ url: item.url, status: item.status })),
    totalImageBytesFromHeaders: imageResponses.reduce((total, item) => total + item.bytes, 0),
  };
  console.log('AWESOME_ADVENTURE_PRODUCTION_PERFORMANCE ' + JSON.stringify(report));
  expect(metrics.ttfbMs).toBeGreaterThan(0);
  expect(metrics.lcpMs).toBeGreaterThan(0);
  expect(metrics.heroNaturalWidth).toBeGreaterThan(0);
  expect(report.failedImageResponses).toEqual([]);

  if (process.env.PRODUCTION_RELEASE_AUDIT === 'true') {
    expect(metrics.ttfbMs).toBeLessThan(isMobile ? 800 : 500);
    expect(metrics.lcpMs).toBeLessThan(isMobile ? 2500 : 2000);
    expect(metrics.cls).toBeLessThanOrEqual(0.1);
    expect(metrics.totalBlockingTimeEstimateMs).toBeLessThan(isMobile ? 300 : 200);
    expect(report.heroImageBytes).toBeGreaterThan(0);
    expect(report.heroImageBytes).toBeLessThan(isMobile ? 60_000 : 150_000);
    expect(report.totalImageBytesFromHeaders).toBeLessThan(isMobile ? 1_000_000 : 2_500_000);
  }
});


test('deployed guest booking lookup accepts current AWE references before secure verification', async ({ page }) => {
  test.skip(process.env.GITHUB_EVENT_NAME === 'pull_request', 'Run only after the lookup fix is deployed on main');

  const response = await page.request.post('https://awesomeadventure.tours/api/bookings/lookup', {
    data: {
      reference: 'AWE-20261202-999999',
      contactVerification: 'lookup-smoke-no-record@example.invalid',
    },
    timeout: 20_000,
  });
  expect(response.status()).toBe(404);
  const payload = await response.json();
  expect(payload.success).toBe(false);
  expect(payload.found).toBe(false);
  expect(payload.error).not.toMatch(/invalid booking reference format/i);
});

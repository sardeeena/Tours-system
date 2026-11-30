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

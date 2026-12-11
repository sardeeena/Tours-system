import { test, expect } from '@playwright/test';

const tourSlug = 'orange-bay-island-snorkeling';
const tourPath = `/excursions/${tourSlug}`;
const tabIds = ['overview', 'itinerary', 'included', 'details', 'reviews'] as const;
const tabNames = ['Overview', 'Itinerary', 'Included', 'Details & FAQ', 'Reviews'];

test('excursion information tabs switch accessibly at mobile, tablet and desktop widths', async ({ page }) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto(tourPath);

    for (let index = 0; index < tabIds.length; index += 1) {
      const tab = page.getByRole('tab', { name: tabNames[index] });
      await expect(tab).toBeVisible();
      await tab.click();
      await expect(tab).toHaveAttribute('aria-selected', 'true');
      await expect(page.locator(`#tour-tab-panel-${tabIds[index]}`)).toBeVisible();
    }

    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(dimensions.content, `horizontal overflow at ${viewport.width}px`)
      .toBeLessThanOrEqual(dimensions.viewport + 2);
  }
});

test('excursion tabs support arrow-key navigation and expose one selected tab', async ({ page }) => {
  await page.goto(tourPath);
  const overview = page.getByRole('tab', { name: 'Overview' });
  await overview.focus();
  await page.keyboard.press('ArrowRight');

  await expect(page.getByRole('tab', { name: 'Itinerary' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#tour-tab-panel-itinerary')).toBeVisible();
  await expect(page.getByRole('tab', { selected: true })).toHaveCount(1);
});

test('booking progress presents four clear stages on mobile, tablet and desktop without submitting a reservation', async ({ page }) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto(`/booking?tour=${tourSlug}`);

    if (viewport.width < 768) {
      const progress = page.getByRole('progressbar', { name: 'Booking progress' });
      await expect(progress).toHaveAttribute('aria-valuemin', '1');
      await expect(progress).toHaveAttribute('aria-valuemax', '4');
      await expect(progress).toHaveAttribute('aria-valuenow', '1');
      const mobileProgressHeader = progress.locator('xpath=../..').locator('div.flex.justify-between').first();
      await expect(mobileProgressHeader.getByText('Your Excursion', { exact: true })).toBeVisible();
      await expect(mobileProgressHeader.getByText('Stage 1 of 4', { exact: true })).toBeVisible();
    } else {
      const desktopProgress = page.getByRole('navigation', { name: 'Booking progress' });
      await expect(desktopProgress).toBeVisible();
      await expect(desktopProgress.getByRole('button', { name: 'Your Excursion' })).toHaveAttribute('aria-current', 'step');
      await expect(desktopProgress.getByRole('button', { name: 'Your Arrangements' })).toBeDisabled();
      await expect(desktopProgress.getByRole('button', { name: 'Your Details' })).toBeDisabled();
      await expect(desktopProgress.getByRole('button', { name: 'Confirm Reservation' })).toBeDisabled();
    }

    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(dimensions.content, `booking horizontal overflow at ${viewport.width}px`)
      .toBeLessThanOrEqual(dimensions.viewport + 2);
  }
});


test('booking recovers an expired saved date and keeps a selected departure without refetching', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  await page.addInitScript((slug) => {
    localStorage.setItem('rse_supabase_url', 'https://booking-flow-test.supabase.co');
    localStorage.setItem('rse_supabase_anon_key', 'sb_publishable_booking-flow-test-key-1234567890');
    localStorage.setItem('aat_cookie_consent_v1', JSON.stringify({
      necessary: true,
      analytics: false,
      marketing: false,
      updatedAt: new Date().toISOString(),
      version: '2',
    }));
    localStorage.setItem('rse_booking_draft_v1', JSON.stringify({
      tourSlug: slug,
      date: '2020-01-01',
      departureId: 'expired-departure',
      departureTime: '07:00 AM',
      currentStep: 1,
    }));
  }, tourSlug);

  // Supply a deterministic public catalogue row so this journey remains
  // isolated from production data and does not require live Supabase credentials.
  await page.route('**/rest/v1/tours*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([{
        id: 'test-tour-id',
        slug: tourSlug,
        title: 'Orange Bay Test Excursion',
        short_description: 'A test excursion for the booking journey.',
        description: 'A deterministic browser-test excursion.',
        destination_id: 'test-destination',
        duration: '4 hours',
        duration_type: 'Half Day',
        duration_hours: 4,
        tour_type: 'Shared',
        is_exclusive: false,
        status: 'published',
        featured: false,
        price: 20,
        child_price: 10,
        private_price: null,
        rating: 4.8,
        review_count: 0,
        badge: null,
        languages: ['English'],
        max_guests: 20,
        pickup_available: true,
        pickup_info: 'Hotel pickup is available.',
        cancellation_policy: 'Test cancellation policy.',
        available_days: [],
        departure_time: '08:30 AM',
        difficulty: 'Easy',
        age_restrictions: '',
        sort_order: 1,
        destinations: { id: 'test-destination', name: 'Hurghada', slug: 'hurghada' },
        tour_categories: [],
        tour_images: [{ image_url: 'https://example.com/test-tour.jpg', is_primary: true, sort_order: 1 }],
        tour_highlights: [],
      }]),
    });
  });

  let availabilityRequests = 0;
  let requestedDate = '';
  await page.route('**/rest/v1/rpc/get_tour_departure_slots*', async (route) => {
    availabilityRequests += 1;
    const body = route.request().postDataJSON() as { p_tour_identifier?: string; p_date?: string };
    requestedDate = body.p_date || '';
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([{
        departure_id: 'test-confirmed-departure',
        tour_id: body.p_tour_identifier || 'test-tour',
        date: requestedDate,
        start_time: '08:30 AM',
        end_time: '01:30 PM',
        status: 'confirmed',
        capacity: 20,
        booked_count: 0,
        remaining_capacity: 20,
        is_available: true,
        minimum_notice_hours: 0,
      }]),
    });
  });

  await page.goto(`/booking?tour=${tourSlug}`);
  await expect(page.getByRole('heading', { name: 'Choose your date' })).toBeVisible();

  const dateInput = page.getByLabel('Choose another date');
  await expect.poll(async () => dateInput.inputValue()).not.toBe('2020-01-01');
  await expect.poll(() => availabilityRequests).toBeGreaterThan(0);
  expect(requestedDate).not.toBe('2020-01-01');

  const departure = page.getByRole('button', { name: /08:30 AM/ });
  await expect(departure).toBeVisible();
  const requestsAfterAvailabilityLoaded = availabilityRequests;
  await departure.click();
  await expect(departure).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: /Choose Pickup/i })).toBeEnabled();

  // Selecting a time updates only local selection state; it must not fetch
  // the same date's availability a second time.
  expect(availabilityRequests).toBe(requestsAfterAvailabilityLoaded);

  await page.getByRole('button', { name: /Choose Pickup/i }).click();
  await expect(page.getByRole('progressbar', { name: 'Booking progress' })).toHaveAttribute('aria-valuenow', '2');
});

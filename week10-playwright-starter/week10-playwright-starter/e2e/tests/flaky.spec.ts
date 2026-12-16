import { test, expect } from '../fixtures';
import { STATE } from '../test-env';

// Part F: these 4 tests fail. The app is fine: each test is wrong.
// Find why (read the error, open the trace), fix the TEST, and write one line
// above it saying what was wrong. Do not change the app.

test.describe('as organiser', () => {
  test.use({ storageState: STATE.organiser });

  // Wrong: expect(page.url()).toContain(...) checks immediately without waiting for navigation.
  test('F1: booking opens My bookings', async ({ page, createEvent }) => {
    const event = await createEvent({ capacity: 5 });
    await page.goto(`/events/${event.id}`);
    await page.getByLabel('Seats').fill('1');
    await page.getByRole('button', { name: 'Book' }).click();
    await expect(page).toHaveURL(/\/my-bookings$/);
  });

  // Wrong: Cancel opens a confirm() dialog that Playwright auto-dismisses unless accepted.
  test('F3: cancelling a booking', async ({ page, createEvent, organiserApi }) => {
    const event = await createEvent({ capacity: 5 });
    await organiserApi.post(`/events/${event.id}/bookings`, { data: { seats: 1 } });

    await page.goto('/my-bookings');
    const row = page.getByRole('listitem').filter({ hasText: event.title });
    page.once('dialog', (dialog) => dialog.accept());
    await row.getByRole('button', { name: 'Cancel' }).click();
    await expect(row).toBeHidden();
  });

  // Wrong: the hardcoded date 2026-11-20T10:00 is in the past, so form validation rejects it.
  test('F4: creating an event', async ({ page, organiserApi }) => {
    const futureDate = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().slice(0, 16);
    await page.goto('/events/new');
    await page.getByLabel('Title').fill(`Hack Day ${Date.now()}-${Math.floor(Math.random() * 1000)}`);
    await page.getByLabel('Starts at').fill(futureDate);
    await page.getByLabel('Location').fill('Lab 3');
    await page.getByRole('button', { name: 'Create event' }).click();
    await expect(page).toHaveURL(/\/events\/\d+$/);

    const createdId = page.url().split('/').pop();
    if (createdId) await organiserApi.delete(`/events/${createdId}`);
  });
});

// Wrong: getByText('Workshop') matches multiple elements (strict mode violation).
test('F2: opening the Git Workshop', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Git Workshop' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Git Workshop');
});

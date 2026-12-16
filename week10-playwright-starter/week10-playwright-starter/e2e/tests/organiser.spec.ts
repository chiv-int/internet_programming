import { test, expect } from '../fixtures';
import { STATE } from '../test-env';

test('D5: an organiser creates an event and a student books it', async ({ browser, organiserApi }) => {
  const organiserContext = await browser.newContext({ storageState: STATE.organiser });
  const studentContext = await browser.newContext({ storageState: STATE.student });
  let createdEventId: string | undefined;

  try {
    const organiser = await organiserContext.newPage();
    const title = `Design Sprint ${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const futureDate = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().slice(0, 16);

    await organiser.goto('/events/new');
    await organiser.getByLabel('Title').fill(title);
    await organiser.getByLabel('Starts at').fill(futureDate);
    await organiser.getByLabel('Location').fill('Room 201');
    await organiser.getByLabel('Capacity').fill('2');
    await organiser.getByRole('button', { name: 'Create event' }).click();

    await expect(organiser).toHaveURL(/\/events\/\d+$/);
    createdEventId = organiser.url().split('/').pop();

    const student = await studentContext.newPage();
    await student.goto('/');
    await student.getByRole('link', { name: title }).click();
    await student.getByLabel('Seats').fill('2');
    await student.getByRole('button', { name: 'Book' }).click();
    await expect(student).toHaveURL(/\/my-bookings$/);

    await organiser.reload();
    await expect(organiser.getByText('This event is full.')).toBeVisible();
  } finally {
    await studentContext.close();
    await organiserContext.close();
    if (createdEventId) {
      await organiserApi.delete(`/events/${createdEventId}`);
    }
  }
});

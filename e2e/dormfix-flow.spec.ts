import { expect, test } from '@playwright/test';

test('main user flow: register, validate empty title, create, reload, search, edit, and delete a request', async ({
  page,
}) => {
  const runId = String(Date.now()).slice(-5);
  const uniqueEmail = `e2e-student-${runId}@fpt.edu.vn`;
  const roomCode = `C-${runId.slice(-3)}`;
  const initialTitle = `Leaking sink pipe #${runId}`;
  const updatedTitle = `${initialTitle} (urgent)`;

  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'DormFix', exact: true }),
  ).toBeVisible();

  // 1. Register a new student account using role/label locators
  await page.getByRole('tab', { name: 'Register' }).click();
  await page.getByLabel('Full Name *').fill('E2E Resident');
  await page.getByLabel('Email *').fill(uniqueEmail);
  await page.getByLabel(/Password \*/).fill('e2ePassword123');
  await page.getByRole('button', { name: 'Register' }).click();

  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();

  // 2. Empty title validation check (client blocks invalid submit)
  await page.getByRole('button', { name: 'Submit Request' }).click();
  await expect(page.getByRole('alert')).toHaveText('Title is required');

  // 3. Create a valid maintenance request using US-05 AI triage suggestion
  await page.getByLabel('Title *').fill(initialTitle);
  await page.getByLabel('Room *').fill(roomCode);
  await page
    .getByLabel('Description *')
    .fill('Water is leaking rapidly from the ceiling above my desk.');
  await page
    .getByRole('button', { name: 'Suggest Category & Priority' })
    .click();
  await expect(page.getByLabel('Category', { exact: true })).toHaveValue(
    'plumbing',
  );
  await expect(page.getByLabel('Priority', { exact: true })).toHaveValue(
    'urgent',
  );
  await page.getByRole('button', { name: 'Submit Request' }).click();

  await expect(
    page.getByRole('heading', { name: initialTitle, exact: true }),
  ).toBeVisible();

  // 4. Reload page to confirm persistence from SQLite, then search by room
  await page.reload();
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  await page
    .getByRole('searchbox', { name: /Search by room/i })
    .fill(roomCode);
  const card = page.getByRole('article').filter({ hasText: initialTitle });
  await expect(card).toBeVisible();

  // 5. Edit the request
  await card.getByRole('button', { name: 'Edit' }).click();
  await page.getByLabel('Title *').fill(updatedTitle);
  await page.getByRole('button', { name: 'Save Changes' }).click();
  const updatedCard = page
    .getByRole('article')
    .filter({ hasText: updatedTitle });
  await expect(updatedCard).toBeVisible();

  // 6. Delete the request with confirmation
  await updatedCard.getByRole('button', { name: 'Delete' }).click();
  await updatedCard.getByRole('button', { name: 'Confirm' }).click();
  await expect(
    page.getByRole('heading', { name: updatedTitle, exact: true }),
  ).toHaveCount(0);
});

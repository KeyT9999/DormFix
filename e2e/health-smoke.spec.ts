import { expect, test } from '@playwright/test';

test('loads DormFix home page cleanly', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'DormFix', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: /Maintenance Requests/i }),
  ).toBeVisible();
});

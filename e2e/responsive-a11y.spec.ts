import { expect, test } from '@playwright/test';

test.describe('Lab 06 Responsive (375px) & Accessibility checks', () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test('renders cleanly at 375px width with zero horizontal overflow, skip link, and keyboard reachability', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(
      page.getByRole('heading', { name: 'DormFix', exact: true }),
    ).toBeVisible();

    const overflowPx = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflowPx).toBeLessThanOrEqual(0);

    // First Tab reaches the skip-to-content link
    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', {
      name: /skip to maintenance board/i,
    });
    await expect(skipLink).toBeFocused();

    // Every visible input/select has an accessible name
    await expect(page.getByLabel('Email *')).toBeVisible();
    await expect(page.getByLabel(/Password \*/)).toBeVisible();
    await expect(
      page.getByRole('searchbox', { name: /Search by room/i }),
    ).toBeVisible();
  });
});

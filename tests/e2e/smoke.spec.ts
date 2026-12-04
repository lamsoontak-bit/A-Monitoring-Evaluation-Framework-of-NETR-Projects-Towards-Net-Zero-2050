// T02 smoke test: proves the Playwright pipeline runs against a real build.
// The full acceptance suite (hero demo, period switch, keyboard, axe) arrives in T17.
import { expect, test } from '@playwright/test';

test('app loads with the prototype banner and the build SHA in the footer', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('note').first()).toContainText(
    'Illustrative capstone prototype. Not official NETR data.',
  );
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('footer code')).toHaveText(/^([0-9a-f]{7}|local)$/);
});

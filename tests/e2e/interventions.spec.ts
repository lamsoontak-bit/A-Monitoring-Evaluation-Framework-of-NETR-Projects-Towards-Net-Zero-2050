// T16: Policy Interventions in a real browser (Architecture §9.3; artboard 5).
import { expect, test } from '@playwright/test';

test('queue shows both cards and links back to the project', async ({ page }) => {
  await page.goto('/#interventions/2026-Q4');
  await expect(page.getByRole('article')).toHaveCount(2);
  const sol = page.getByRole('article', { name: 'INT-SOL · Outcome below target' });
  await expect(sol).toContainText('Rule check confirms trigger');
  await expect(sol).toContainText('15 Jan 2027');
  await sol.getByRole('link', { name: 'Solar Pilot' }).click();
  await expect(page).toHaveURL(/#projects\/2026-Q4\/SOL$/);
});

test('arriving at a selected intervention focuses its card', async ({ page }) => {
  await page.goto('/#interventions/2026-Q4/INT-GRID');
  await expect(page.getByRole('heading', { level: 2, name: 'INT-GRID · Critical milestone overdue' })).toBeFocused();
});

test('the view offers no buttons or form controls besides the period selector', async ({ page }) => {
  await page.goto('/#interventions/2026-Q4');
  await expect(page.locator('main button, main input, main select, main textarea, main form')).toHaveCount(0);
});

test('the review note says nothing is sent, approved or assigned automatically', async ({ page }) => {
  await page.goto('/#interventions/2026-Q4');
  await expect(page.getByText('Nothing here is sent, approved or assigned automatically.')).toBeVisible();
});

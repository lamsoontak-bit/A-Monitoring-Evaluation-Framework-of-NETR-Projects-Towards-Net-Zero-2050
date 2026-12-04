// T15: Project Performance in a real browser (Architecture §9.2; artboards 3, 4).
import { expect, test } from '@playwright/test';

test('selecting a project updates the hash and moves focus to the detail heading', async ({ page }) => {
  await page.goto('/#projects/2026-Q4');
  await page.getByRole('link', { name: 'Grid Upgrade Pilot' }).first().click();
  await expect(page).toHaveURL(/#projects\/2026-Q4\/GRID$/);
  await expect(page.getByRole('heading', { level: 2, name: 'Grid Upgrade Pilot' })).toBeFocused();
});

test('SOL detail links to its dependency and its intervention', async ({ page }) => {
  await page.goto('/#projects/2026-Q4/SOL');
  const detail = page.getByRole('region', { name: 'Solar Pilot' });
  await expect(detail).toContainText('64 of 100 GWh');
  await expect(detail).toContainText('95 days overdue');
  await detail.getByRole('link', { name: /View intervention INT-SOL/ }).click();
  await expect(page).toHaveURL(/#interventions\/2026-Q4\/INT-SOL$/);
});

test('GRID detail shows the overdue milestone and the enabling-project note', async ({ page }) => {
  await page.goto('/#projects/2026-Q4/GRID');
  const detail = page.getByRole('region', { name: 'Grid Upgrade Pilot' });
  await expect(detail).toContainText('95 days overdue at 31 Dec 2026');
  await expect(detail).toContainText('Not applicable (enabling project)');
  await detail.getByRole('link', { name: 'Solar Pilot' }).click();
  await expect(page).toHaveURL(/#projects\/2026-Q4\/SOL$/);
});

test('phone: the table stacks into labelled cards', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await page.goto('/#projects/2026-Q4');
  await expect(page.locator('thead')).toBeHidden();
  const display = await page.locator('tbody tr').first().evaluate((el) => getComputedStyle(el).display);
  expect(display).toBe('grid');
});

// T14: Portfolio Overview in a real browser (Architecture §9.1; artboards 1, 2).
import { expect, test } from '@playwright/test';

test('Q4 overview shows the KPIs and the alerts link to projects', async ({ page }) => {
  await page.goto('/#overview/2026-Q4');
  await expect(page.getByRole('region', { name: 'Projects on schedule' })).toContainText('3 of 4');
  await expect(page.getByRole('region', { name: 'Outcome gap or risk' })).toContainText('2 of 4');
  await expect(page.getByRole('region', { name: 'Avoided emissions' })).toContainText('0.82 of 1.00 MtCO₂e/yr');
  await expect(page.getByRole('region', { name: 'Open interventions' })).toContainText('2');
  await page.getByRole('link', { name: 'Open Solar Pilot' }).click();
  await expect(page).toHaveURL(/#projects\/2026-Q4\/SOL$/);
});

test('Q2 overview shows the coverage note and goes back to the latest period', async ({ page }) => {
  await page.goto('/#overview/2026-Q2');
  await expect(page.getByText('Project-level data is not available for this period.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Avoided emissions' })).toContainText('0.40 of 0.50');
  await page.getByRole('link', { name: 'Go to latest period (2026 Q4)' }).click();
  await expect(page).toHaveURL(/#overview\/2026-Q4$/);
  await expect(page.getByRole('region', { name: 'Projects on schedule' })).toContainText('3 of 4');
});

test('chart data table opens', async ({ page }) => {
  await page.goto('/#overview/2026-Q4');
  await page.getByText('Show chart data as a table').click();
  await expect(page.getByRole('row', { name: /2026 Q3 0\.65 0\.75 87%/ })).toBeVisible();
});

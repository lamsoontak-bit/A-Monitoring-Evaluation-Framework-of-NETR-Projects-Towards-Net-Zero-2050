// §13 acceptance: an earlier quarter refreshes the figures and never shows Q4 project data.
import { expect, test } from '@playwright/test';

const Q4_PROJECT_VALUES = ['64 of 100', '100 MW installed', '95 days', 'INT-SOL', 'INT-GRID', 'Below target'];

test('switching to 2026 Q2 refreshes the figures, then back to Q4', async ({ page }) => {
  await page.goto('/#overview/2026-Q4');
  await page.getByRole('radio', { name: '2026 Q2' }).check();
  await expect(page).toHaveURL(/#overview\/2026-Q2$/);
  await expect(page.getByRole('region', { name: 'Avoided emissions' })).toContainText('0.40 of 0.50');
  await expect(page.getByRole('region', { name: 'Projects on schedule' })).toContainText('Not available for this period');
  await page.getByRole('radio', { name: '2026 Q4' }).check();
  await expect(page.getByRole('region', { name: 'Projects on schedule' })).toContainText('3 of 4');
});

for (const period of ['2026-Q1', '2026-Q2', '2026-Q3']) {
  test(`${period}: no Q4 project data on any view`, async ({ page }) => {
    for (const hash of [`#overview/${period}`, `#projects/${period}/SOL`, `#projects/${period}/GRID`, `#interventions/${period}`]) {
      await page.goto(`/${hash}`);
      const text = await page.locator('main').innerText();
      for (const value of Q4_PROJECT_VALUES) expect(text, `${hash} shows "${value}"`).not.toContain(value);
    }
  });
}

test('switching period on the interventions view drops a selection that no longer exists', async ({ page }) => {
  await page.goto('/#interventions/2026-Q4/INT-SOL');
  await page.getByRole('radio', { name: '2026 Q3' }).check();
  await expect(page).toHaveURL(/#interventions\/2026-Q3$/);
});

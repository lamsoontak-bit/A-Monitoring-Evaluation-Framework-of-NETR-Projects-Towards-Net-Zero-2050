// Hero demo path, Architecture §14 steps 1–5, exactly as scripted.
import { expect, test } from '@playwright/test';

test('hero demo: overview → Solar Pilot → INT-SOL', async ({ page }) => {
  // 1. App opens on Overview · 2026 Q4.
  await page.goto('/');
  await expect(page).toHaveURL(/#overview\/2026-Q4$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Portfolio overview');
  await expect(page.getByText('Pilot portfolio · 2026 Q4 · snapshot 31 Dec 2026')).toBeVisible();

  // 2. KPIs: 3 of 4 on schedule · 2 of 4 with outcome gap or risk · 0.82 of 1.00 MtCO₂e/yr (82%) · 2 open.
  await expect(page.getByRole('region', { name: 'Projects on schedule' })).toContainText('3 of 4');
  await expect(page.getByRole('region', { name: 'Outcome gap or risk' })).toContainText('2 of 4');
  const emissions = page.getByRole('region', { name: 'Avoided emissions' });
  await expect(emissions).toContainText('0.82 of 1.00 MtCO₂e/yr');
  await expect(emissions).toContainText('82% of demo target');
  await expect(page.getByRole('region', { name: 'Open interventions' })).toContainText('2');

  // 3. Alert "Solar Pilot: exports below target" → Project Performance · SOL.
  const attention = page.getByRole('region', { name: 'Needs attention' });
  await expect(attention).toContainText('Solar Pilot');
  await expect(attention).toContainText('Below target');
  await expect(attention).toContainText('64 of 100 GWh');
  await attention.getByRole('link', { name: 'Open Solar Pilot' }).click();
  await expect(page).toHaveURL(/#projects\/2026-Q4\/SOL$/);

  // 4. Detail: 100 MW installed, on schedule, alongside 64 of 100 GWh (64%), below target;
  //    risk "grid access constraint"; dependency GRID (delayed, 95 days overdue).
  const detail = page.getByRole('region', { name: 'Solar Pilot' });
  await expect(page.getByRole('heading', { level: 2, name: 'Solar Pilot' })).toBeFocused();
  const impl = detail.getByRole('region', { name: /Implementation/ });
  await expect(impl).toContainText('On schedule');
  await expect(impl).toContainText('100 MW installed');
  const outcome = detail.getByRole('region', { name: /Outcome/ });
  await expect(outcome).toContainText('Below target');
  await expect(outcome).toContainText('64 of 100 GWh');
  await expect(outcome).toContainText('64% of target');
  await expect(detail).toContainText('Grid access constraint');
  await expect(detail).toContainText('Grid Upgrade Pilot · Delayed · 95 days overdue');

  // 5. "View intervention" → INT-SOL: confirm the grid constraint with the operator; owner;
  //    decision authority; due 15 Jan 2027; status Open / proposed.
  await detail.getByRole('link', { name: /View intervention INT-SOL/ }).click();
  await expect(page).toHaveURL(/#interventions\/2026-Q4\/INT-SOL$/);
  const card = page.getByRole('article', { name: /INT-SOL/ });
  await expect(page.getByRole('heading', { level: 2, name: /INT-SOL/ })).toBeFocused();
  await expect(card).toContainText('Confirm the grid constraint with the operator');
  await expect(card).toContainText('Project lead, working with grid operator');
  await expect(card).toContainText('Policy review lead (demo role)');
  await expect(card).toContainText('15 Jan 2027');
  await expect(card).toContainText('Open / proposed');
});

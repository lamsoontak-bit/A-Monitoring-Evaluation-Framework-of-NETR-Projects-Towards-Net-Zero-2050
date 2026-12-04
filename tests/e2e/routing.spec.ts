// T11: the hash and the app state stay in step in a real browser (Architecture §7).
import { expect, test } from '@playwright/test';

test('no hash opens #overview/2026-Q4', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/#overview\/2026-Q4$/);
});

test('an invalid hash is replaced, not added to history', async ({ page }) => {
  await page.goto('/#projects-SOL-2026-Q4');
  await expect(page).toHaveURL(/#overview\/2026-Q4$/);
  expect(await page.evaluate(() => history.length)).toBe(1);
});

test('a valid deep link is kept', async ({ page }) => {
  await page.goto('/#projects/2026-Q4/SOL');
  await expect(page).toHaveURL(/#projects\/2026-Q4\/SOL$/);
});

test('changing the hash later is parsed; an invalid one falls back', async ({ page }) => {
  await page.goto('/#interventions/2026-Q4/INT-GRID');
  await page.evaluate(() => {
    window.location.hash = '#interventions/2026-Q2/INT-GRID';
  });
  await expect(page).toHaveURL(/#overview\/2026-Q4$/);
});

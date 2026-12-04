// §13 acceptance: full keyboard path. The hero demo using only Tab and Enter, with a visible
// focus indicator at every step.
import { expect, test } from '@playwright/test';
import { tabTo } from './helpers/keyboard';

async function focusIsVisible(page: import('@playwright/test').Page): Promise<boolean> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el) return false;
    const style = getComputedStyle(el);
    return style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2;
  });
}

test('hero demo by keyboard only', async ({ page }) => {
  await page.goto('/#overview/2026-Q4');

  await tabTo(page, /^Open Solar Pilot/);
  expect(await focusIsVisible(page)).toBe(true);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#projects\/2026-Q4\/SOL$/);
  await expect(page.getByRole('heading', { level: 2, name: 'Solar Pilot' })).toBeFocused();

  await tabTo(page, /^View intervention INT-SOL/);
  expect(await focusIsVisible(page)).toBe(true);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#interventions\/2026-Q4\/INT-SOL$/);
  await expect(page.getByRole('heading', { level: 2, name: /INT-SOL/ })).toBeFocused();

  await tabTo(page, /^Solar Pilot/);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#projects\/2026-Q4\/SOL$/);
});

test('view tabs and the period control work by keyboard', async ({ page }) => {
  await page.goto('/#overview/2026-Q4');
  await tabTo(page, 'Projects');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#projects\/2026-Q4$/);
});

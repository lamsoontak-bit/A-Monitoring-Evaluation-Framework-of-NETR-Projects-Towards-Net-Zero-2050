// T12: layout and core components in a real browser (Architecture §9.4, §10, §12).
import { expect, test } from '@playwright/test';

const BANNER = 'Illustrative capstone prototype. Not official NETR data.';

test.describe('desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('banner on every view; tabs mark the current view', async ({ page }) => {
    for (const [hash, title] of [
      ['#overview/2026-Q4', 'Portfolio overview'],
      ['#projects/2026-Q4', 'Project performance'],
      ['#interventions/2026-Q4', 'Policy interventions'],
    ] as const) {
      await page.goto(`/${hash}`);
      await expect(page.getByRole('note').first()).toContainText(BANNER);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    }
    const nav = page.getByRole('navigation', { name: 'Dashboard views' });
    await nav.getByRole('link', { name: 'Overview' }).click();
    await expect(page).toHaveURL(/#overview\/2026-Q4$/);
    await expect(nav.getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page');
  });

  test('skip link is the first Tab stop and moves focus to main', async ({ page }) => {
    await page.goto('/#overview/2026-Q4');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main-content')).toBeFocused();
    await expect(page).toHaveURL(/#overview\/2026-Q4$/);
  });

  test('period radio group changes the period, the hash and the announcement', async ({ page }) => {
    await page.goto('/#overview/2026-Q4');
    const group = page.getByRole('group', { name: 'Reporting period' });
    await expect(group).toBeVisible();
    await expect(page.getByLabel('Period', { exact: true })).toBeHidden();
    await group.getByRole('radio', { name: '2026 Q2' }).check();
    await expect(page).toHaveURL(/#overview\/2026-Q2$/);
    await expect(page.getByTestId('period-announcement')).toHaveText('Showing 2026 Q2');
    await expect(page.getByText('Pilot portfolio · 2026 Q2 · snapshot 30 Jun 2026')).toBeVisible();
  });

  test('period radios work by keyboard', async ({ page }) => {
    await page.goto('/#overview/2026-Q4');
    await page.getByRole('radio', { name: '2026 Q4' }).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page).toHaveURL(/#overview\/2026-Q3$/);
  });
});

test.describe('phone (below 600 px)', () => {
  test.use({ viewport: { width: 375, height: 740 } });

  test('period becomes a native select; view tabs move to a bottom bar', async ({ page }) => {
    await page.goto('/#overview/2026-Q4');
    await expect(page.getByRole('group', { name: 'Reporting period' })).toBeHidden();
    const select = page.getByLabel('Period', { exact: true });
    await expect(select).toBeVisible();
    await select.selectOption('2026-Q1');
    await expect(page).toHaveURL(/#overview\/2026-Q1$/);

    const nav = page.getByRole('navigation', { name: 'Dashboard views' });
    const box = await nav.boundingBox();
    expect(box && Math.round(box.y + box.height)).toBe(740);
    await nav.getByRole('link', { name: 'Interventions' }).click();
    await expect(page).toHaveURL(/#interventions\/2026-Q1$/);
  });

  for (const hash of ['#overview/2026-Q4', '#overview/2026-Q2', '#projects/2026-Q4', '#interventions/2026-Q4']) {
    test(`no horizontal page scroll at 375 px: ${hash}`, async ({ page }) => {
      await page.goto(`/${hash}`);
      await page.evaluate(() => document.fonts.ready);
      // Name any element that sticks out, so a failure says what to fix.
      const offenders = await page.evaluate(() =>
        [...document.querySelectorAll('body *')]
          .filter((el) => el.getBoundingClientRect().right > window.innerWidth + 0.5)
          .filter((el) => !el.closest('[hidden], details:not([open]) > :not(summary)'))
          .map((el) => `${el.tagName.toLowerCase()}.${String(el.className)} → ${Math.round(el.getBoundingClientRect().right)}`)
          .slice(0, 8),
      );
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(offenders, offenders.join('\n')).toEqual([]);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

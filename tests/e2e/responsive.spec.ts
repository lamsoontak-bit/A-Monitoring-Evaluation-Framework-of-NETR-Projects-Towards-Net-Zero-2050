// T18 acceptance (Architecture §12): usable at 360 px, touch targets ≥ 44 px, a visible focus
// ring on every Tab stop. Each failure names the element so it can be fixed.
import { expect, test, type Page } from '@playwright/test';

const PAGES = [
  '#overview/2026-Q4',
  '#overview/2026-Q2',
  '#projects/2026-Q4',
  '#projects/2026-Q4/SOL',
  '#projects/2026-Q4/GRID',
  '#interventions/2026-Q4',
  '#interventions/2026-Q4/INT-SOL',
];

async function open(page: Page, hash: string) {
  await page.goto(`/${hash}`);
  await page.evaluate(() => document.fonts.ready);
}

test.describe('360 px', () => {
  test.use({ viewport: { width: 360, height: 760 } });

  for (const hash of PAGES) {
    test(`no horizontal scroll and nothing off-screen: ${hash}`, async ({ page }) => {
      await open(page, hash);
      const summary = page.getByText('Show chart data as a table');
      if (await summary.count()) await summary.click();
      const offenders = await page.evaluate(() =>
        [...document.querySelectorAll('body *')]
          .filter((el) => el.getBoundingClientRect().right > window.innerWidth + 0.5)
          .filter((el) => !el.closest('.visually-hidden'))
          .map((el) => `${el.tagName.toLowerCase()}.${String(el.className)} → ${Math.round(el.getBoundingClientRect().right)}`)
          .slice(0, 8),
      );
      expect(offenders, offenders.join('\n')).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    });
  }

  test('project table stacks into labelled cards', async ({ page }) => {
    await open(page, '#projects/2026-Q4');
    await expect(page.locator('thead')).toBeHidden();
    const label = await page
      .locator('tbody td')
      .first()
      .evaluate((el) => getComputedStyle(el, '::before').content);
    expect(label).toBe('"Schedule"');
  });

  test('bottom bar does not cover the end of the page', async ({ page }) => {
    await open(page, '#interventions/2026-Q4');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const sha = page.locator('footer code');
    const nav = page.getByRole('navigation', { name: 'Dashboard views' });
    const [shaBox, navBox] = await Promise.all([sha.boundingBox(), nav.boundingBox()]);
    expect(shaBox && navBox && shaBox.y + shaBox.height <= navBox.y).toBe(true);
  });
});

for (const viewport of [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'phone', width: 360, height: 760 },
]) {
  test.describe(`touch targets and focus, ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    for (const hash of PAGES) {
      test(`every control is at least 44 × 44 px: ${hash}`, async ({ page }) => {
        await open(page, hash);
        const small = await page.evaluate(() => {
          const targets = [
            ...document.querySelectorAll<HTMLElement>('a[href], button, select, summary'),
            // Radios are visually replaced by their label text.
            ...[...document.querySelectorAll<HTMLInputElement>('input[type="radio"]')].map(
              (r) => r.nextElementSibling as HTMLElement,
            ),
          ];
          return targets
            .filter((el) => {
              const r = el.getBoundingClientRect();
              return r.width > 0 && r.height > 0 && r.bottom > 0; // displayed (skip link sits above the page)
            })
            // WCAG 2.5.8 inline exception: a link inside a sentence takes the line height of the text.
            .filter((el) => !(getComputedStyle(el).display === 'inline' && el.closest('p, li > span, dd')))
            .filter((el) => {
              const r = el.getBoundingClientRect();
              return r.height < 44 - 0.5 || r.width < 44 - 0.5;
            })
            .map((el) => {
              const r = el.getBoundingClientRect();
              return `${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 30)}" ${Math.round(r.width)}×${Math.round(r.height)}`;
            });
        });
        expect(small, small.join('\n')).toEqual([]);
      });
    }

    test('every Tab stop shows a focus ring', async ({ page }) => {
      for (const hash of ['#overview/2026-Q4', '#projects/2026-Q4/SOL', '#interventions/2026-Q4']) {
        await open(page, hash);
        const missing: string[] = [];
        for (let i = 0; i < 40; i += 1) {
          await page.keyboard.press('Tab');
          const result = await page.evaluate(() => {
            const el = document.activeElement as HTMLElement | null;
            if (!el || el === document.body) return null;
            // A radio's ring is drawn on the visible label next to it.
            const target = el.matches('input[type="radio"]') ? (el.nextElementSibling as HTMLElement) : el;
            const s = getComputedStyle(target);
            const ok = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2;
            return { ok, name: `${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 30)}"` };
          });
          if (!result) break;
          if (!result.ok) missing.push(`${hash}: ${result.name}`);
        }
        expect(missing, missing.join('\n')).toEqual([]);
      }
    });
  });
}

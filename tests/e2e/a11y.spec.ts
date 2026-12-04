// §12, §13: axe-core scan on every view, at desktop and phone widths.
// Zero serious or critical issues (colour contrast included).
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PAGES = [
  '#overview/2026-Q4',
  '#overview/2026-Q2',
  '#projects/2026-Q4',
  '#projects/2026-Q4/SOL',
  '#projects/2026-Q4/GRID',
  '#interventions/2026-Q4',
  '#interventions/2026-Q4/INT-GRID',
];

for (const viewport of [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'phone', width: 375, height: 800 },
]) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    for (const hash of PAGES) {
      test(`axe: ${hash}`, async ({ page }) => {
        await page.goto(`/${hash}`);
        await page.evaluate(() => document.fonts.ready);
        // Open the chart table so its contents are scanned too.
        const summary = page.getByText('Show chart data as a table');
        if (await summary.count()) await summary.click();
        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        const serious = results.violations
          .filter((v) => v.impact === 'serious' || v.impact === 'critical')
          .map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).slice(0, 4).join(' | ')}`);
        expect(serious, serious.join('\n')).toEqual([]);
      });
    }
  });
}

// §13 acceptance: no official claim or national verdict. The banner is on every view and
// the footer states the method caveats.
import { expect, test } from '@playwright/test';

const BANNER = 'Illustrative capstone prototype. Not official NETR data.';

for (const hash of ['#overview/2026-Q4', '#overview/2026-Q2', '#projects/2026-Q4/SOL', '#interventions/2026-Q4']) {
  test(`banner and caveats on ${hash}`, async ({ page }) => {
    await page.goto(`/${hash}`);
    await expect(page.getByRole('note').first()).toContainText(BANNER);
    const footer = page.getByRole('contentinfo');
    await expect(footer).toContainText('All records are synthetic demonstration data.');
    await expect(footer).toContainText('No national Net Zero 2050 verdict is made or implied.');
    await expect(footer).toContainText('decisions are made outside this tool');
  });
}

test('no wording claims official status or a national verdict', async ({ page }) => {
  for (const hash of ['#overview/2026-Q4', '#projects/2026-Q4/GRID', '#interventions/2026-Q4']) {
    await page.goto(`/${hash}`);
    const text = (await page.locator('main').innerText()).toLowerCase();
    // Phrases that would claim a verdict or a decision. ("Nothing here is sent, approved or assigned
    // automatically" is the opposite claim, so the bare word "approved" is not checked.)
    for (const phrase of ['on track for net zero', 'off track for net zero', 'official figure', 'has been approved', 'approval granted', 'directive issued']) {
      expect(text, `${hash} contains "${phrase}"`).not.toContain(phrase);
    }
  }
});

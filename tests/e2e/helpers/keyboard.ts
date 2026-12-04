// Keyboard helpers for e2e tests: move focus with Tab only, as a keyboard user would.
import { expect, type Page } from '@playwright/test';

/** Presses Tab until the focused element's accessible text matches, then returns. */
export async function tabTo(page: Page, name: string | RegExp, maxPresses = 80): Promise<void> {
  for (let i = 0; i < maxPresses; i += 1) {
    await page.keyboard.press('Tab');
    const label = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return '';
      return (el.getAttribute('aria-label') ?? el.innerText ?? '').replace(/\s+/g, ' ').trim();
    });
    if (typeof name === 'string' ? label === name : name.test(label)) return;
  }
  expect.soft(false, `Never reached "${String(name)}" with Tab`).toBe(true);
  throw new Error(`Tab never reached ${String(name)}`);
}

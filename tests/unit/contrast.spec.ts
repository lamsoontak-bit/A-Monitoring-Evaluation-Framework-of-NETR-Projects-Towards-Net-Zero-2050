// T18 acceptance: colour contrast meets WCAG 2.2 AA for every text/background pair the design
// uses (4.5:1 for text, 3:1 for the focus ring and other non-text indicators). Colours are read
// from tokens.css, so a token change that breaks contrast fails here.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(process.cwd(), 'src/styles/tokens.css'), 'utf8');
const token = (name: string): string => {
  const m = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css);
  if (!m?.[1]) throw new Error(`token --${name} not found`);
  return m[1];
};

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  ) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (l1 + 0.05) / (l2 + 0.05);
}

const TEXT_PAIRS: [string, string, string][] = [
  ['body text', token('ink'), token('surface')],
  ['muted text on white', token('muted'), token('surface')],
  ['muted text on panels', token('muted'), token('surface-2')],
  ['muted text on grey panels', token('muted'), token('surface-3')],
  ['links', token('link'), token('surface')],
  ['links on panels', token('link'), token('surface-2')],
  ['on-schedule badge', token('ok-fg'), token('ok-bg')],
  ['warning badge', token('warn-fg'), token('warn-bg')],
  ['delayed badge', token('bad-fg'), token('bad-bg')],
  ['neutral badge', token('na-fg'), token('na-bg')],
  ['header text', token('on-navy'), token('navy')],
  ['header muted text', token('on-navy-muted'), token('navy')],
  ['period options', token('on-navy'), token('navy-2')],
  ['selected period', token('navy'), token('surface')],
  ['banner', token('banner-fg'), token('banner-bg')],
  ['estimate label in chart', token('ok-fg'), token('surface')],
  ['breakdown segment 1', '#ffffff', '#0a5f5e'],
  ['breakdown segment 2', '#ffffff', '#0e7c7b'],
  ['breakdown segment 3', '#ffffff', '#1b6f9a'],
  ['open-count badge', '#1d1300', token('warn-accent')],
  ['gap segment', token('warn-fg'), '#f7e1b3'],
];

describe('WCAG 2.2 AA contrast (§12)', () => {
  it.each(TEXT_PAIRS)('%s: at least 4.5:1', (_name, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it('focus ring is at least 3:1 against white and the navy header', () => {
    const ring = /--focus-ring:\s*\d+px solid (#[0-9a-fA-F]{6})/.exec(css)?.[1];
    expect(ring).toBeDefined();
    expect(contrast(ring!, token('surface'))).toBeGreaterThanOrEqual(3);
    expect(contrast(ring!, token('navy'))).toBeGreaterThanOrEqual(3);
  });

  it('the contrast function matches known values', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });
});

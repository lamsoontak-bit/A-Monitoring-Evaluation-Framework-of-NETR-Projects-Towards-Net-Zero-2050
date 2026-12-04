// T14 acceptance: Portfolio Overview renders the selector's view-model (Architecture §9.1).
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getBundledSeed } from '../../src/domain/bundledSeed';
import { selectOverview } from '../../src/domain/selectors';
import { PortfolioOverview } from '../../src/views/PortfolioOverview/PortfolioOverview';

const seed = getBundledSeed();
const text = (el: ReactElement) =>
  renderToStaticMarkup(el)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');

describe('Overview, 2026 Q4 (artboard 1)', () => {
  const html = renderToStaticMarkup(<PortfolioOverview vm={selectOverview(seed, '2026-Q4')} />);
  const t = text(<PortfolioOverview vm={selectOverview(seed, '2026-Q4')} />);

  it('KPIs: 3 of 4 · 2 of 4 (1 below, 1 at risk) · 0.82 of 1.00 MtCO₂e/yr (82%), 0.18 below, Estimated · 2 open', () => {
    expect(t).toContain('Projects on schedule 3 of 4');
    expect(t).toContain('Outcome gap or risk 2 of 4 1 below target (Solar) · 1 at risk (Grid)');
    expect(t).toContain('Avoided emissions Estimated 0.82 of 1.00 MtCO₂e/yr 82% of demo target · 0.18 below');
    expect(t).toContain('Open interventions 2 Open / proposed · first due 15 Jan 2027');
    expect(html).toContain('href="#interventions/2026-Q4"');
  });

  it('headline from the selector', () => {
    expect(t).toContain('Projects are mostly on schedule, but estimated avoided emissions reach 82% of the demo target');
  });

  it('Needs attention: SOL then GRID, each linking to its project, then the summary warning', () => {
    const sol = html.indexOf('href="#projects/2026-Q4/SOL"');
    const grid = html.indexOf('href="#projects/2026-Q4/GRID"');
    const warning = html.indexOf('Portfolio summary warning');
    expect(sol).toBeGreaterThan(-1);
    expect(grid).toBeGreaterThan(sol);
    expect(warning).toBeGreaterThan(grid);
    expect(t).toContain('100 MW installed, but 64 of 100 GWh (64%). Grid access constraint.');
    expect(t).toContain('Critical milestone 95 days overdue at snapshot.');
    expect(t).toContain('does not open a third intervention');
  });

  it('emissions breakdown panel and trend chart are present', () => {
    expect(t).toContain('Where the 0.82 comes from');
    expect(html).toContain('data-testid="trend-chart"');
  });
});

describe('Overview, 2026 Q2 (artboard 2)', () => {
  const html = renderToStaticMarkup(<PortfolioOverview vm={selectOverview(seed, '2026-Q2')} />);
  const t = text(<PortfolioOverview vm={selectOverview(seed, '2026-Q2')} />);

  it('note, "Not available for this period" KPIs, 0.40 of 0.50 (80%), "Go to latest period" link', () => {
    expect(t).toContain('Project-level data is not available for this period.');
    expect(t.match(/Not available for this period/g)?.length).toBe(3);
    expect(t).toContain('0.40 of 0.50 MtCO₂e/yr 80% of demo target · 0.10 below');
    expect(t).toContain('Go to latest period (2026 Q4)');
    expect(html).toContain('href="#overview/2026-Q4"');
    expect(t).toContain('No project snapshots recorded (0 of 4)');
    expect(t).toContain('No review records for 2026 Q2');
  });

  it('no project alerts, no breakdown, no Q4 figures', () => {
    expect(t).not.toContain('Needs attention');
    expect(t).not.toContain('Where the');
    expect(t).not.toContain('64 of 100');
    expect(t).not.toContain('Solar Pilot');
  });
});

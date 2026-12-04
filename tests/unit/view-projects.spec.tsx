// T15 acceptance: Project Performance renders the selector's view-model (Architecture §9.2).
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getBundledSeed } from '../../src/domain/bundledSeed';
import { selectProjects } from '../../src/domain/selectors';
import { ProjectPerformance } from '../../src/views/ProjectPerformance/ProjectPerformance';

const seed = getBundledSeed();
const text = (el: ReactElement) => renderToStaticMarkup(el).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const html = (el: ReactElement) => renderToStaticMarkup(el);

describe('table (artboards 3, 4)', () => {
  const out = html(<ProjectPerformance vm={selectProjects(seed, '2026-Q4', null)} />);

  it('columns: Schedule, Physical output, Primary outcome, Evidence, Dependency', () => {
    for (const col of ['Project', 'Schedule', 'Physical output', 'Primary outcome', 'Evidence', 'Dependency']) {
      expect(out).toContain(`<th scope="col">${col}</th>`);
    }
    expect(out.match(/<tr/g)).toHaveLength(5);
  });

  it('each column has its own status, and every cell has a label for the stacked phone layout', () => {
    expect(out.match(/data-kind="schedule"/g)).toHaveLength(4);
    expect(out.match(/data-kind="outcome"/g)).toHaveLength(4);
    expect(out.match(/data-label="/g)).toHaveLength(24);
    const t = text(<ProjectPerformance vm={selectProjects(seed, '2026-Q4', null)} />);
    expect(t).toContain('Solar Pilot SOL · Solar ✓ On schedule 100 MW installed ↓ Below target 64 of 100 GWh (64%) Unvalidated (synthetic) Depends on Grid Upgrade Pilot');
    expect(t).toContain('Grid Upgrade Pilot GRID · Grid (enabling) ! Delayed 2 of 3 works complete △ At risk Not available Unvalidated (synthetic) Enables Solar Pilot');
  });

  it('project names link to their detail', () => {
    expect(out).toContain('href="#projects/2026-Q4/SOL"');
    expect(out).toContain('Select a project for its milestones');
  });
});

describe('SOL detail (§14 step 4)', () => {
  const t = text(<ProjectPerformance vm={selectProjects(seed, '2026-Q4', 'SOL')} />);
  const out = html(<ProjectPerformance vm={selectProjects(seed, '2026-Q4', 'SOL')} />);

  it('100 MW on schedule alongside 64 of 100 GWh (64%) below target', () => {
    expect(t).toContain('Implementation ✓ On schedule 100 MW installed');
    expect(t).toContain('Outcome ↓ Below target Electricity exported to grid 64 of 100 GWh 64% of target · 36 GWh below. Below the 90% review threshold.');
  });

  it('grid constraint risk; depends on GRID (delayed, 95 days overdue); link to INT-SOL', () => {
    expect(t).toContain('Grid access constraint.');
    expect(t).toContain('Depends on Grid Upgrade Pilot · Delayed · 95 days overdue');
    expect(out).toContain('href="#interventions/2026-Q4/INT-SOL"');
    expect(t).toContain('View intervention INT-SOL · Open / proposed · due 15 Jan 2027');
  });

  it('evidence panel and emissions contribution', () => {
    expect(t).toContain('Synthetic scenario: operator export meter');
    expect(t).toContain('0.32 of 0.50 MtCO₂e/yr');
    expect(out).toContain('tabindex="-1"');
  });
});

describe('GRID detail', () => {
  const t = text(<ProjectPerformance vm={selectProjects(seed, '2026-Q4', 'GRID')} />);

  it('feeder connection 95 days overdue; emissions not applicable; enables SOL; link to INT-GRID', () => {
    expect(t).toContain('Solar feeder connection critical Not complete · planned 27 Sep 2026 · 95 days overdue at 31 Dec 2026');
    expect(t).toContain('Not applicable (enabling project)');
    expect(t).toContain('Excluded does not mean zero impact');
    expect(t).toContain('Enables Solar Pilot · Below target · 64%');
    expect(t).toContain('View intervention INT-GRID');
    expect(t).toContain('Attainment not available: no result recorded. This is not a zero.');
  });
});

describe('earlier period (Q2)', () => {
  const t = text(<ProjectPerformance vm={selectProjects(seed, '2026-Q2', 'GRID')} />);

  it('cells and detail figures read "Not available for this period"; no Q4 values', () => {
    // 4 rows x 5 cells = 20, plus output, outcome and risk in the detail. GRID's emissions say
    // "Not applicable (enabling project)" instead, because that is true in every period.
    expect(t.match(/Not available for this period/g)).toHaveLength(23);
    expect(t).toContain('Not applicable (enabling project)');
    expect(t).toContain('Grid Upgrade Pilot');
    expect(t).not.toContain('95 days');
    expect(t).not.toContain('INT-GRID');
    expect(t).toContain('No intervention for this project in this period.');
  });
});

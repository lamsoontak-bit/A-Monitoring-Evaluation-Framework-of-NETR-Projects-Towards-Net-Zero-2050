// T13 acceptance: evidence, milestone, trend and breakdown components (Architecture §10, §12),
// rendered from the real selectors.
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EmissionsBreakdown } from '../../src/components/EmissionsBreakdown';
import { EvidencePanel } from '../../src/components/EvidencePanel';
import { MilestoneList } from '../../src/components/MilestoneList';
import { TrendChart } from '../../src/components/TrendChart';
import { getBundledSeed } from '../../src/domain/bundledSeed';
import { selectOverview, selectProjects } from '../../src/domain/selectors';

const html = (el: ReactElement) => renderToStaticMarkup(el);
const seed = getBundledSeed();
const q4 = selectOverview(seed, '2026-Q4');
const sol = selectProjects(seed, '2026-Q4', 'SOL').selected!;
const grid = selectProjects(seed, '2026-Q4', 'GRID').selected!;

describe('TrendChart + TrendTable', () => {
  const out = html(<TrendChart rows={q4.trend} summary={q4.trendSummary} unitText={q4.emissions.unitText} />);

  it('hand-built SVG with estimate, dashed target, shaded shortfall and the selected period', () => {
    expect(out).toContain('<svg');
    expect(out.match(/<polyline/g)).toHaveLength(2);
    expect(out).toContain('data-testid="trend-shortfall"');
    expect(out).toContain('data-testid="trend-selected"');
    expect(out.match(/<circle/g)).toHaveLength(8);
  });

  it('has a text summary the chart is labelled by, and the do-not-add note', () => {
    expect(out).toContain('The estimate has trailed the demo target in every quarter; 2026 Q4 82%');
    expect(out).toMatch(/role="img" aria-labelledby="[^"]+-summary"/);
    expect(out).toContain('Do not add quarters together. Whole portfolio, unfiltered.');
  });

  it('table alternative in <details> with every quarter', () => {
    expect(out).toContain('<details');
    expect(out).toContain('Show chart data as a table');
    for (const row of ['2026 Q1', '0.20', '0.25', '80%', '2026 Q3', '87%', '0.82', '1.00', '82%']) expect(out).toContain(row);
    expect(out.match(/<tr/g)).toHaveLength(5);
  });

  it('is always unfiltered: an earlier period still shows all four quarters, with that period marked', () => {
    const q2 = selectOverview(seed, '2026-Q2');
    const q2out = html(<TrendChart rows={q2.trend} summary={q2.trendSummary} unitText={q2.emissions.unitText} />);
    expect(q2out.match(/data-period="/g)).toHaveLength(4);
    expect(q2out).toMatch(/<tr aria-current="true"[^>]*><th scope="row">2026 Q2<\/th>/);
  });

  it('a missing value is left out of the lines, not drawn at zero', () => {
    const rows = q4.trend.map((r) => (r.periodId === '2026-Q3' ? { ...r, value: null, valueText: 'Not available' } : r));
    const gapOut = html(<TrendChart rows={rows} summary="s" unitText="u" />);
    expect(gapOut.match(/<circle/g)).toHaveLength(7);
    expect(gapOut).toContain('Not available');
  });
});

describe('EvidencePanel', () => {
  it('shows all eight evidence fields from §10 for the SOL export figure', () => {
    const ev = sol.outcome.state === 'value' ? sol.outcome.value.evidence : null;
    const out = html(<EvidencePanel title="Evidence for the export figure" evidence={ev!} />);
    for (const term of ['Result type', 'Source', 'As of', 'Unit', 'Method', 'Confidence', 'Validation', 'Evidence owner']) {
      expect(out).toContain(`<dt>${term}</dt>`);
    }
    for (const v of ['Reported', 'Synthetic scenario: operator export meter', '31 Dec 2026', 'GWh', 'Medium', 'Unvalidated (synthetic)', 'Project lead (demo role)']) {
      expect(out).toContain(v);
    }
  });

  it('shows the validation note for stale evidence', () => {
    const ev = sol.outcome.state === 'value' ? sol.outcome.value.evidence : null;
    const out = html(<EvidencePanel title="t" evidence={{ ...ev!, state: 'stale', note: 'Validation note: evidence is out of date.' }} />);
    expect(out).toContain('Validation note: evidence is out of date.');
  });
});

describe('MilestoneList', () => {
  it('GRID: planned vs completed, critical flag, 95 days overdue at the snapshot date', () => {
    const out = html(<MilestoneList milestones={grid.milestones} asOfText="31 Dec 2026" />);
    expect(out).toContain('Substation upgrade');
    expect(out).toContain('Planned 31 Aug 2026 · done 2 Sep 2026 (2 days late)');
    expect(out).toContain('Not complete · planned 27 Sep 2026 · 95 days overdue at 31 Dec 2026');
    expect(out).toContain('critical');
    expect(out).toContain('data-status="overdue"');
    expect(out).toContain('counted to the reporting snapshot date (31 Dec 2026), not today');
  });

  it('SOL: all complete, no overdue footnote', () => {
    const out = html(<MilestoneList milestones={sol.milestones} asOfText="31 Dec 2026" />);
    expect(out).not.toContain('overdue');
    expect(out.match(/data-status="complete"/g)).toHaveLength(3);
  });

  it('renders nothing for an empty list (earlier periods)', () => {
    expect(html(<MilestoneList milestones={[]} asOfText="30 Jun 2026" />)).toBe('');
  });
});

describe('EmissionsBreakdown', () => {
  const data = q4.breakdown.state === 'value' ? q4.breakdown.value : null;
  const out = html(<EmissionsBreakdown data={data!} unitText={q4.emissions.unitText} />);

  it('shows each counted project and the gap', () => {
    expect(out).toContain('Where the 0.82 comes from');
    for (const seg of ['Solar 0.32', 'Efficiency 0.30', 'Bioenergy 0.20', 'Gap 0.18']) expect(out).toContain(seg);
  });

  it('explains the shortfall and the enabling-project exclusion', () => {
    expect(out).toContain('Solar is 0.18 short of its own 0.50 demo target; Efficiency and Bioenergy meet theirs.');
    expect(out).toContain('Grid Upgrade Pilot is an enabling project:');
    expect(out).toContain('not counted twice');
    expect(out).toContain('not calculated from the GWh shown');
  });

  it('flags a partial result without treating the missing project as zero', () => {
    const partial = { ...data!, state: 'partial' as const, missing: [{ projectId: 'BIO', name: 'Bioenergy Pilot', shortName: 'Bioenergy' }] };
    expect(html(<EmissionsBreakdown data={partial} unitText="u" />)).toContain(
      'Partial: no estimate for Bioenergy Pilot. Missing values are not treated as zero.',
    );
  });
});

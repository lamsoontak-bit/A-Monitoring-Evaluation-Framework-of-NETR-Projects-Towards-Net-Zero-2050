// T12 acceptance: core components (Architecture §10, §11, §12), rendered to static markup.
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { KpiCard } from '../../src/components/KpiCard';
import { PeriodSelector } from '../../src/components/PeriodSelector';
import { BANNER_TEXT, PrototypeBanner } from '../../src/components/PrototypeBanner';
import { ScopeLabel } from '../../src/components/ScopeLabel';
import { badgeParts, StatusBadge } from '../../src/components/StatusBadge';
import { ValueOrState } from '../../src/components/ValueOrState';
import { ViewNav } from '../../src/components/ViewNav';
import { getBundledSeed } from '../../src/domain/bundledSeed';
import { selectOverview } from '../../src/domain/selectors';
import { OUTCOME_STATUSES, SCHEDULE_STATUSES } from '../../src/domain/types';

const html = (el: ReactElement) => renderToStaticMarkup(el);
const seed = getBundledSeed();

describe('PrototypeBanner (§9.4)', () => {
  it('shows the required text and has no dismiss control', () => {
    const out = html(<PrototypeBanner />);
    expect(BANNER_TEXT).toBe('Illustrative capstone prototype. Not official NETR data.');
    expect(out).toContain(BANNER_TEXT);
    expect(out).not.toMatch(/<button|dismiss|close/i);
  });
});

describe('StatusBadge (§12)', () => {
  it('always has an icon shape and text, never colour alone', () => {
    for (const status of SCHEDULE_STATUSES) {
      const { icon, label } = badgeParts({ kind: 'schedule', status });
      expect(icon.trim()).not.toBe('');
      expect(label.trim()).not.toBe('');
      expect(html(<StatusBadge kind="schedule" status={status} />)).toContain(label);
    }
    for (const status of OUTCOME_STATUSES) {
      const { icon, label } = badgeParts({ kind: 'outcome', status });
      expect(icon.trim()).not.toBe('');
      expect(html(<StatusBadge kind="outcome" status={status} />)).toContain(label);
    }
  });

  it('icons are hidden from screen readers; the text carries the meaning', () => {
    expect(html(<StatusBadge kind="schedule" status="delayed" />)).toContain('aria-hidden="true"');
  });

  it('red ("bad") is used only for delayed', () => {
    const bad = [
      ...SCHEDULE_STATUSES.map((s) => ['schedule', s, badgeParts({ kind: 'schedule', status: s }).tone]),
      ...OUTCOME_STATUSES.map((s) => ['outcome', s, badgeParts({ kind: 'outcome', status: s }).tone]),
    ].filter(([, , tone]) => tone === 'bad');
    expect(bad).toEqual([['schedule', 'delayed', 'bad']]);
  });

  it('matches the design: ✓ On schedule, ↓ Below target, ! Delayed, △ At risk', () => {
    expect(badgeParts({ kind: 'schedule', status: 'on_schedule' })).toMatchObject({ icon: '✓', label: 'On schedule' });
    expect(badgeParts({ kind: 'outcome', status: 'below_target' })).toMatchObject({ icon: '↓', label: 'Below target' });
    expect(badgeParts({ kind: 'schedule', status: 'delayed' })).toMatchObject({ icon: '!', label: 'Delayed' });
    expect(badgeParts({ kind: 'outcome', status: 'at_risk' })).toMatchObject({ icon: '△', label: 'At risk' });
    expect(badgeParts({ kind: 'intervention', status: 'open', label: 'Open / proposed' }).label).toBe('Open / proposed');
  });
});

describe('ValueOrState (§11)', () => {
  it('shows the value when present, including a real zero', () => {
    expect(html(<ValueOrState state="value">0 GWh</ValueOrState>)).toBe('0 GWh');
  });

  it('four states have distinct wording and a distinct marker', () => {
    const states = ['not_available', 'not_applicable', 'unknown', 'missing_evidence'] as const;
    const outs = states.map((s) => html(<ValueOrState state={s} />));
    expect(outs).toEqual([
      expect.stringContaining('Not available'),
      expect.stringContaining('Not applicable (enabling project)'),
      expect.stringContaining('Unknown'),
      expect.stringContaining('Missing evidence'),
    ]);
    states.forEach((s, i) => expect(outs[i]).toContain(`data-state="${s}"`));
    expect(new Set(outs).size).toBe(4);
  });

  it('wording can be specific, e.g. "Not available for this period"', () => {
    expect(html(<ValueOrState state="not_available" text="Not available for this period" />)).toContain(
      'Not available for this period',
    );
  });
});

describe('PeriodSelector (§10, §12)', () => {
  const periods = seed.periods;
  const out = html(<PeriodSelector periods={periods} value="2026-Q4" onChange={() => {}} />);

  it('offers all four periods as a radio group and as a select', () => {
    expect(out.match(/type="radio"/g)).toHaveLength(4);
    expect(out.match(/<option /g)).toHaveLength(4);
    expect(out).toContain('<legend');
  });

  it('marks the current period and announces it via aria-live', () => {
    const radios = out.match(/<input type="radio"[^>]*>/g) ?? [];
    const checked = radios.filter((r) => r.includes('checked'));
    expect(checked).toHaveLength(1);
    expect(checked[0]).toContain('value="2026-Q4"');
    expect(out).toContain('aria-live="polite"');
    expect(out).toContain('Showing 2026 Q4');
  });
});

describe('ViewNav (§10)', () => {
  it('links each view to its hash and marks the current one', () => {
    const out = html(<ViewNav current="projects" periodId="2026-Q2" openCount={null} />);
    expect(out).toContain('href="#overview/2026-Q2"');
    expect(out).toContain('href="#projects/2026-Q2"');
    expect(out).toContain('href="#interventions/2026-Q2"');
    expect(out.match(/aria-current="page"/g)).toHaveLength(1);
    expect(out).toMatch(/href="#projects\/2026-Q2" aria-current="page"/);
  });

  it('shows the open-intervention count when there is one', () => {
    expect(html(<ViewNav current="overview" periodId="2026-Q4" openCount={2} />)).toContain('2 open');
  });
});

describe('ScopeLabel and KpiCard (§10)', () => {
  it('scope label reads "Pilot portfolio · 2026 Q4 · snapshot 31 Dec 2026"', () => {
    const vm = selectOverview(seed, '2026-Q4');
    expect(html(<ScopeLabel period={vm.period} />)).toContain('Pilot portfolio · 2026 Q4 · snapshot 31 Dec 2026');
  });

  it('KPI card shows value, comparison, tag, note and link', () => {
    const out = html(
      <KpiCard
        label="Avoided emissions"
        tag="Estimated"
        value="0.82"
        comparison="of 1.00 MtCO₂e/yr"
        note="82% of demo target · 0.18 below"
        link={{ href: '#interventions/2026-Q4', label: 'View queue' }}
      />,
    );
    for (const part of ['Avoided emissions', 'Estimated', '0.82', 'of 1.00 MtCO₂e/yr', '0.18 below', 'View queue']) {
      expect(out).toContain(part);
    }
  });
});

// T10 acceptance: view-models per view (Architecture §8, §9, §14). Views render these as-is.
import { describe, expect, it } from 'vitest';
import { getBundledSeed } from '../../src/domain/bundledSeed';
import {
  HUMAN_REVIEW_NOTE,
  NO_PROJECT_DETAIL,
  selectInterventions,
  selectOverview,
  selectProjects,
  type Available,
} from '../../src/domain/selectors';

const seed = getBundledSeed();
const EARLY = ['2026-Q1', '2026-Q2', '2026-Q3'] as const;

function val<T>(a: Available<T>): T {
  if (a.state !== 'value') throw new Error(`expected a value, got not_available: ${a.reason}`);
  return a.value;
}

describe('Portfolio Overview, Q4 (§9.1, §14 steps 1–2)', () => {
  const vm = selectOverview(seed, '2026-Q4');

  it('scope and headline', () => {
    expect(vm.period.scopeLabel).toBe('Pilot portfolio · 2026 Q4');
    expect(vm.period.asOfText).toBe('31 Dec 2026');
    expect(vm.headline).toBe(
      'Projects are mostly on schedule, but estimated avoided emissions reach 82% of the demo target',
    );
    expect(vm.coverageNote).toBeNull();
  });

  it('KPIs: 3 of 4 · 2 of 4 (1 below, 1 at risk) · 0.82 of 1.00 (82%), 0.18 below, Estimated · 2 open', () => {
    expect(val(vm.onSchedule).text).toBe('3 of 4');
    expect(val(vm.onSchedule).delayed.map((p) => p.name)).toEqual(['Grid Upgrade Pilot']);
    expect(val(vm.outcomeIssues).text).toBe('2 of 4');
    expect(val(vm.outcomeIssues).detailText).toBe('1 below target (Solar) · 1 at risk (Grid)');
    expect(vm.emissions).toMatchObject({
      valueText: '0.82',
      targetText: '1.00',
      unitText: 'MtCO₂e/yr',
      percentText: '82%',
      shortfallText: '0.18 below',
      resultTypeLabel: 'Estimated',
    });
    expect(val(vm.openInterventions)).toEqual({ count: 2, firstDueText: '15 Jan 2027' });
  });

  it('trend: four rows, Q4 selected, never filtered', () => {
    expect(vm.trend.map((r) => [r.label, r.valueText, r.targetText, r.percentText, r.selected])).toEqual([
      ['2026 Q1', '0.20', '0.25', '80%', false],
      ['2026 Q2', '0.40', '0.50', '80%', false],
      ['2026 Q3', '0.65', '0.75', '87%', false],
      ['2026 Q4', '0.82', '1.00', '82%', true],
    ]);
    expect(vm.trendSummary).toBe('The estimate has trailed the demo target in every quarter; 2026 Q4 82%');
  });

  it('Needs attention: SOL then GRID, then the summary warning', () => {
    expect(vm.alerts.map((a) => [a.projectId, a.scheduleLabel, a.outcomeLabel])).toEqual([
      ['SOL', 'On schedule', 'Below target'],
      ['GRID', 'Delayed', 'At risk'],
    ]);
    expect(vm.alerts[0]?.outcomeSummary).toBe('64 of 100 GWh (64%)');
    expect(vm.alerts[1]?.daysOverdue).toBe(95);
    expect(vm.summaryWarning).toContain('does not open a third intervention');
  });

  it('breakdown: Solar 0.32, Efficiency 0.30, Bio 0.20, gap 0.18; GRID excluded', () => {
    const b = val(vm.breakdown);
    expect(b.contributions.map((c) => [c.shortName, c.valueText, c.meetsTarget])).toEqual([
      ['Solar', '0.32', false],
      ['Efficiency', '0.30', true],
      ['Bioenergy', '0.20', true],
    ]);
    expect([b.totalText, b.targetText, b.gapText, b.state]).toEqual(['0.82', '1.00', '0.18', 'complete']);
    expect(b.contributions.map((c) => [c.targetText, c.shortfallText])).toEqual([
      ['0.50', '0.18 below'],
      ['0.30', 'on target'],
      ['0.20', 'on target'],
    ]);
    expect(b.excluded.map((p) => p.name)).toEqual(['Grid Upgrade Pilot']);
  });
});

describe('Portfolio Overview, Q1–Q3 (§8 earlier periods, artboard 2)', () => {
  it.each(EARLY)('%s: project figures are not available; trend still shown', (id) => {
    const vm = selectOverview(seed, id);
    for (const kpi of [vm.onSchedule, vm.outcomeIssues, vm.openInterventions, vm.breakdown]) {
      expect(kpi).toEqual({ state: 'not_available', reason: NO_PROJECT_DETAIL });
    }
    expect(vm.alerts).toEqual([]);
    expect(vm.summaryWarning).toBeNull();
    expect(vm.coverageNote).toContain('not carried back');
    expect(vm.trend.find((r) => r.selected)?.periodId).toBe(id);
    expect(vm.latestPeriodId).toBe('2026-Q4');
  });

  it('Q2 matches artboard 2', () => {
    const vm = selectOverview(seed, '2026-Q2');
    expect(vm.headline).toBe('In 2026 Q2 the estimate reached 80% of the demo target; project detail was not reported');
    expect(vm.emissions).toMatchObject({ valueText: '0.40', targetText: '0.50', percentText: '80%', shortfallText: '0.10 below' });
    expect(vm.onScheduleNote).toBe('No project snapshots recorded (0 of 4)');
    expect(vm.outcomeIssuesNote).toBe('Outcome status is not inferred from schedule');
    expect(vm.openInterventionsNote).toBe('No review records for 2026 Q2');
  });

  it.each(EARLY)('%s: no Q4 project values leak into any view', (id) => {
    const text = JSON.stringify([
      selectOverview(seed, id),
      selectProjects(seed, id, 'SOL'),
      selectInterventions(seed, id, 'INT-SOL'),
    ]);
    for (const q4Value of ['64 of 100', '100 MW installed', '95 days', 'INT-SOL', 'INT-GRID', '0.32', 'Below target']) {
      expect(text).not.toContain(q4Value);
    }
  });
});

describe('Project Performance (§9.2, §14 step 4)', () => {
  it('Q4 table rows: separate schedule, output, outcome, evidence and dependency', () => {
    const vm = selectProjects(seed, '2026-Q4', null);
    expect(
      vm.rows.map((r) => [r.codeLabel, val(r.schedule).label, val(r.physicalOutput), val(r.outcome).summary, val(r.evidence).label, r.dependencyText]),
    ).toEqual([
      ['SOL · Solar', 'On schedule', '100 MW installed', '64 of 100 GWh (64%)', 'Unvalidated (synthetic)', 'Depends on Grid Upgrade Pilot'],
      ['EFF · Efficiency', 'On schedule', '20 sites upgraded', '25 of 25 GWh (100%)', 'Unvalidated (synthetic)', 'None'],
      ['GRID · Grid (enabling)', 'Delayed', '2 of 3 works complete', 'Not available', 'Unvalidated (synthetic)', 'Enables Solar Pilot'],
      ['BIO · Bioenergy', 'On schedule', '10 MW commissioned', '15 of 15 GWh (100%)', 'Unvalidated (synthetic)', 'None'],
    ]);
    expect(vm.selected).toBeNull();
  });

  it('SOL detail: on schedule alongside 64% below target; grid risk; depends on GRID (delayed, 95 days); INT-SOL', () => {
    const d = selectProjects(seed, '2026-Q4', 'SOL').selected!;
    expect(val(d.schedule).label).toBe('On schedule');
    expect(val(d.physicalOutput)).toBe('100 MW installed');
    expect(val(d.outcome)).toMatchObject({
      label: 'Below target',
      valueText: '64 of 100 GWh',
      percentText: '64%',
      shortfallText: '36 GWh below',
      belowReviewThreshold: true,
    });
    expect(val(d.outcome).evidence).toMatchObject({
      resultType: 'Reported',
      source: 'Synthetic scenario: operator export meter',
      asOfText: '31 Dec 2026',
      confidence: 'Medium',
      label: 'Unvalidated (synthetic)',
      owner: 'Project lead (demo role)',
    });
    expect(val(d.riskSummary)).toMatch(/^Grid access constraint/);
    expect(d.dependsOn).toEqual([
      expect.objectContaining({ projectId: 'GRID', scheduleLabel: 'Delayed', daysOverdue: 95 }),
    ]);
    expect(d.emissions).toMatchObject({ state: 'value', valueText: '0.32 of 0.50 MtCO₂e/yr', percentText: '64%' });
    expect(d.intervention).toEqual({
      id: 'INT-SOL',
      statusLabel: 'Open / proposed',
      dueText: '15 Jan 2027',
      proposedAction: 'Confirm the grid constraint with the operator, agree a recovery action, and review next-period exports.',
    });
    expect(d.milestones.map((m) => [m.name, m.status])).toEqual([
      ['Site works complete', 'complete'],
      ['Panels installed', 'complete'],
      ['Commissioning', 'complete'],
    ]);
  });

  it('GRID detail: feeder connection 95 days overdue; emissions not applicable; enables SOL; INT-GRID', () => {
    const d = selectProjects(seed, '2026-Q4', 'GRID').selected!;
    expect(d.milestones.map((m) => [m.name, m.status, m.daysOverdue, m.daysLate])).toEqual([
      ['Substation upgrade', 'complete', null, null],
      ['Line reinforcement', 'complete_late', null, 2],
      ['Solar feeder connection', 'overdue', 95, null],
    ]);
    expect(d.emissions).toMatchObject({ state: 'not_applicable', text: 'Not applicable (enabling project)' });
    expect(d.emissions.state === 'not_applicable' && d.emissions.note).toContain('Excluded does not mean zero impact');
    expect(d.enables).toEqual([expect.objectContaining({ projectId: 'SOL', outcomeLabel: 'Below target', percentText: '64%' })]);
    expect(val(d.outcome).valueText).toBe('Not available');
    expect(d.intervention?.id).toBe('INT-GRID');
  });

  it('Q2: rows say not available; detail keeps project facts but no figures or milestone judgements', () => {
    const vm = selectProjects(seed, '2026-Q2', 'GRID');
    for (const r of vm.rows) {
      expect(r.schedule.state).toBe('not_available');
      expect(r.outcome.state).toBe('not_available');
      expect(r.dependencyText).toBe('Not available for this period');
    }
    const d = vm.selected!;
    expect(d.name).toBe('Grid Upgrade Pilot');
    expect(d.milestones).toEqual([]);
    expect(d.intervention).toBeNull();
  });

  it('unknown project gives no detail', () => {
    expect(selectProjects(seed, '2026-Q4', 'NOPE').selected).toBeNull();
  });
});

describe('Policy Interventions (§9.3, §14 step 5)', () => {
  const vm = selectInterventions(seed, '2026-Q4', 'INT-SOL');

  it('counts, headline and the permanent human-review note', () => {
    expect(val(vm.counts)).toEqual({ open: 2, inReview: 0, closed: 0 });
    expect(vm.headline).toBe('Two proposed responses await review, both due 15 Jan 2027');
    expect(vm.note).toBe(HUMAN_REVIEW_NOTE);
    expect(vm.summaryWarningNote).toContain('82% of the demo target');
    expect(vm.selectedInterventionId).toBe('INT-SOL');
  });

  it('INT-SOL card: trigger, evidence with values, rule check, action, owner, authority, due date', () => {
    const c = vm.cards.find((x) => x.id === 'INT-SOL')!;
    expect(c).toMatchObject({
      title: 'Outcome below target',
      statusLabel: 'Open / proposed',
      triggerText: 'Higher-is-better outcome below 90% of a positive, comparable period target (OUTCOME_BELOW_90)',
      proposedAction: 'Confirm the grid constraint with the operator, agree a recovery action, and review next-period exports.',
      actionOwnerRole: 'Project lead, working with grid operator',
      decisionAuthorityRole: 'Policy review lead (demo role)',
      dueText: '15 Jan 2027',
    });
    expect(c.project.name).toBe('Solar Pilot');
    expect(c.evidence).toEqual([
      { id: 'SOL-Q4-EXP', text: '64 of 100 GWh = 64% of target', meta: 'reported 31 Dec 2026 · unvalidated' },
    ]);
    expect(c.ruleCheck).toMatchObject({ status: 'confirmed', message: 'Rule check confirms trigger' });
  });

  it('INT-GRID card: milestone evidence 95 days overdue, confirmed', () => {
    const c = vm.cards.find((x) => x.id === 'INT-GRID')!;
    expect(c.title).toBe('Critical milestone overdue');
    expect(c.evidence[0]).toEqual({
      id: 'GRID-M3',
      text: 'Solar feeder connection planned 27 Sep 2026, not complete: 95 days overdue',
      meta: 'at 31 Dec 2026',
    });
    expect(c.ruleCheck.status).toBe('confirmed');
  });

  it('Q1–Q3: no counts, no cards, selection cleared', () => {
    for (const id of EARLY) {
      const early = selectInterventions(seed, id, 'INT-SOL');
      expect(early.counts.state).toBe('not_available');
      expect(early.cards).toEqual([]);
      expect(early.selectedInterventionId).toBeNull();
      expect(early.headline).toBe(`No review records for ${early.period.label}`);
    }
  });

  it('unknown period throws a clear error', () => {
    expect(() => selectOverview(seed, '2027-Q1')).toThrow('Unknown period "2027-Q1"');
  });
});

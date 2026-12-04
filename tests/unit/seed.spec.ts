// T04 acceptance: the synthetic seed (Architecture §6.4, §16) parses against the T03
// schemas and matches the values the rest of the build depends on.
// Cross-reference checks and indexing are T05 (loadSeed.ts).
import { describe, expect, it } from 'vitest';
import interventionsJson from '../../data/interventions.json';
import observationsJson from '../../data/metric-observations.json';
import milestonesJson from '../../data/milestones.json';
import periodsJson from '../../data/periods.json';
import trendJson from '../../data/portfolio-trend.json';
import snapshotsJson from '../../data/project-snapshots.json';
import projectsJson from '../../data/projects.json';
import { SeedSchema } from '../../src/domain/schemas';

const parsed = SeedSchema.safeParse({
  periods: periodsJson,
  projects: projectsJson,
  milestones: milestonesJson,
  snapshots: snapshotsJson,
  observations: observationsJson,
  trend: trendJson,
  interventions: interventionsJson,
});

if (!parsed.success) {
  // Surface the exact failing file/record in the test output.
  throw new Error(`Seed failed schema validation:\n${JSON.stringify(parsed.error.issues, null, 2)}`);
}
const seed = parsed.data;

const project = (id: string) => seed.projects.find((p) => p.id === id);
const snapshot = (id: string) => seed.snapshots.find((s) => s.projectId === id);
const observation = (id: string) => seed.observations.find((o) => o.id === id);
const emissions = (projectId: string) =>
  seed.observations.filter((o) => o.projectId === projectId && o.metricType === 'emissions');

describe('schema and data rule (§6, §16)', () => {
  it('all seven files pass the T03 schemas (provenance "synthetic" on every record)', () => {
    expect(parsed.success).toBe(true);
  });

  it('every observation and trend source is labelled as a synthetic scenario', () => {
    for (const row of [...seed.observations, ...seed.trend]) {
      expect(row.sourceLabel).toMatch(/^Synthetic scenario: /);
    }
  });

  it('IDs are unique within each file', () => {
    const ids = (rows: { id: string }[]) => rows.map((r) => r.id);
    for (const rows of [
      seed.periods,
      seed.projects,
      seed.milestones,
      seed.observations,
      seed.interventions,
    ]) {
      expect(new Set(ids(rows)).size).toBe(rows.length);
    }
  });
});

describe('periods and coverage (§1, §8)', () => {
  it('has 2026 Q1–Q4 with the quarter-end snapshot dates', () => {
    expect(seed.periods.map((p) => [p.id, p.asOfDate])).toEqual([
      ['2026-Q1', '2026-03-31'],
      ['2026-Q2', '2026-06-30'],
      ['2026-Q3', '2026-09-30'],
      ['2026-Q4', '2026-12-31'],
    ]);
  });

  it('Q1–Q3 have no project detail: no snapshots, observations or interventions', () => {
    const early = ['2026-Q1', '2026-Q2', '2026-Q3'];
    for (const id of early) {
      expect(seed.periods.find((p) => p.id === id)?.hasProjectDetail).toBe(false);
    }
    const rows = [...seed.snapshots, ...seed.observations, ...seed.interventions];
    expect(rows.filter((r) => early.includes(r.periodId))).toEqual([]);
  });

  it('Q4 has project detail for all 4 projects', () => {
    expect(seed.periods.find((p) => p.id === '2026-Q4')?.hasProjectDetail).toBe(true);
    expect(seed.snapshots.map((s) => s.projectId).sort()).toEqual(['BIO', 'EFF', 'GRID', 'SOL']);
  });
});

describe('Q4 values from §6.4', () => {
  it('schedule and outcome statuses', () => {
    expect(seed.snapshots.map((s) => [s.projectId, s.scheduleStatus, s.outcomeStatus])).toEqual([
      ['SOL', 'on_schedule', 'below_target'],
      ['EFF', 'on_schedule', 'meets_target'],
      ['GRID', 'delayed', 'at_risk'],
      ['BIO', 'on_schedule', 'meets_target'],
    ]);
  });

  it('primary outcomes, result types and units', () => {
    const outcome = (projectId: string) => {
      const o = observation(snapshot(projectId)?.primaryOutcomeMetricId ?? '');
      return o && [o.value, o.target, o.unit, o.resultType];
    };
    expect(outcome('SOL')).toEqual([64, 100, 'GWh', 'reported']);
    expect(outcome('EFF')).toEqual([25, 25, 'GWh', 'estimated']);
    expect(outcome('GRID')).toEqual([null, 100, 'MW', 'forecast']);
    expect(outcome('BIO')).toEqual([15, 15, 'GWh', 'reported']);
  });

  it('emissions: SOL 0.32/0.50, EFF 0.30/0.30, BIO 0.20/0.20, all estimated and annualised', () => {
    const row = (id: string) =>
      emissions(id).map((o) => [o.value, o.target, o.resultType, o.timeBasis, o.unit]);
    expect(row('SOL')).toEqual([[0.32, 0.5, 'estimated', 'annualised', 'MtCO2e/yr']]);
    expect(row('EFF')).toEqual([[0.3, 0.3, 'estimated', 'annualised', 'MtCO2e/yr']]);
    expect(row('BIO')).toEqual([[0.2, 0.2, 'estimated', 'annualised', 'MtCO2e/yr']]);
  });

  it('all Q4 evidence is unvalidated', () => {
    expect(new Set(seed.observations.map((o) => o.validationStatus))).toEqual(
      new Set(['unvalidated']),
    );
  });

  it('portfolio trend: 0.20/0.25, 0.40/0.50, 0.65/0.75, 0.82/1.00, estimated', () => {
    expect(seed.trend.map((t) => [t.periodId, t.value, t.target, t.resultType])).toEqual([
      ['2026-Q1', 0.2, 0.25, 'estimated'],
      ['2026-Q2', 0.4, 0.5, 'estimated'],
      ['2026-Q3', 0.65, 0.75, 'estimated'],
      ['2026-Q4', 0.82, 1.0, 'estimated'],
    ]);
  });

  it('counted project emissions add up to the Q4 trend point (checked fully in R5, T07)', () => {
    const counted = seed.projects.filter((p) => p.emissionsTreatment === 'counted');
    const total = counted.flatMap((p) => emissions(p.id)).reduce((sum, o) => sum + (o.value ?? 0), 0);
    expect(total).toBeCloseTo(0.82, 10);
  });
});

describe('GRID and the dependency (§6.4)', () => {
  it('GRID-M3 planned 2026-09-27, not complete, critical', () => {
    const m = seed.milestones.find((x) => x.id === 'GRID-M3');
    expect(m && [m.plannedDate, m.completedDate, m.critical]).toEqual(['2026-09-27', null, true]);
  });

  it('GRID-M3 is 95 whole days before the Q4 snapshot (input for R6b, T08)', () => {
    const days = (Date.UTC(2026, 11, 31) - Date.UTC(2026, 8, 27)) / 86_400_000;
    expect(days).toBe(95);
  });

  it('GRID is an enabling project with no emissions observation', () => {
    expect(project('GRID')?.emissionsTreatment).toBe('enabling_excluded');
    expect(emissions('GRID')).toEqual([]);
  });

  it('SOL depends on GRID', () => {
    expect(snapshot('SOL')?.dependencyProjectIds).toEqual(['GRID']);
  });
});

describe('interventions (§6.4, P5)', () => {
  it('INT-SOL and INT-GRID, both open, due 2027-01-15, same decision authority', () => {
    expect(
      seed.interventions.map((i) => [
        i.id,
        i.triggerCode,
        i.status,
        i.statusLabel,
        i.dueDate,
        i.decisionAuthorityRole,
      ]),
    ).toEqual([
      ['INT-SOL', 'OUTCOME_BELOW_90', 'open', 'Open / proposed', '2027-01-15', 'Policy review lead (demo role)'],
      [
        'INT-GRID',
        'CRITICAL_MILESTONE_OVERDUE_90',
        'open',
        'Open / proposed',
        '2027-01-15',
        'Policy review lead (demo role)',
      ],
    ]);
  });

  it('each cites the evidence its trigger needs', () => {
    expect(seed.interventions.find((i) => i.id === 'INT-SOL')?.evidenceIds).toEqual(['SOL-Q4-EXP']);
    expect(seed.interventions.find((i) => i.id === 'INT-GRID')?.evidenceIds).toEqual(['GRID-M3']);
  });
});

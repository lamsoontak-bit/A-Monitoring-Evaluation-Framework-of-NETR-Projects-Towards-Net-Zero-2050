// T03 acceptance: runtime behaviour of the Zod schemas (Architecture §6).
import { describe, expect, it } from 'vitest';
import type { ZodTypeAny } from 'zod';
import {
  InterventionSchema,
  isCalendarDate,
  MetricObservationSchema,
  MilestoneSchema,
  PeriodSchema,
  PortfolioTrendPointSchema,
  ProjectSchema,
  ProjectSnapshotSchema,
  SeedSchema,
} from '../../src/domain/schemas';
import type {
  Intervention,
  MetricObservation,
  Milestone,
  Period,
  PortfolioTrendPoint,
  Project,
  ProjectSnapshot,
} from '../../src/domain/types';

// ---------- Valid fixtures (synthetic, shaped like the §6.4 seed) ----------

const period: Period = {
  id: '2026-Q4',
  label: '2026 Q4',
  asOfDate: '2026-12-31',
  hasProjectDetail: true,
  provenance: 'synthetic',
};

const project: Project = {
  id: 'GRID',
  name: 'Grid Upgrade Pilot',
  lever: 'Grid (enabling)',
  region: 'Demo region A',
  ownerRole: 'Grid delivery lead (demo role)',
  description: 'Substation and line works that release connection capacity.',
  emissionsTreatment: 'enabling_excluded',
  provenance: 'synthetic',
};

const milestone: Milestone = {
  id: 'GRID-M3',
  projectId: 'GRID',
  name: 'Solar feeder connection',
  plannedDate: '2026-09-27',
  completedDate: null,
  critical: true,
  provenance: 'synthetic',
};

const snapshot: ProjectSnapshot = {
  projectId: 'SOL',
  periodId: '2026-Q4',
  scheduleStatus: 'on_schedule',
  physicalOutputSummary: '100 MW installed',
  primaryOutcomeMetricId: 'SOL-Q4-EXP',
  outcomeStatus: 'below_target',
  riskSummary: 'Grid access constraint.',
  dependencyProjectIds: ['GRID'],
  provenance: 'synthetic',
};

const observation: MetricObservation = {
  id: 'GRID-Q4-CAP',
  projectId: 'GRID',
  periodId: '2026-Q4',
  metricName: 'Connection capacity released',
  metricType: 'outcome',
  unit: 'MW',
  value: null,
  target: 100,
  direction: 'higher_is_better',
  resultType: 'forecast',
  sourceLabel: 'Synthetic scenario: grid works tracker',
  asOfDate: '2026-12-31',
  baselineRef: null,
  methodNote: 'Released only when all works are complete.',
  confidence: 'low',
  validationStatus: 'unvalidated',
  evidenceOwnerRole: 'Grid delivery lead (demo role)',
  timeBasis: 'quarter',
  provenance: 'synthetic',
};

const trendPoint: PortfolioTrendPoint = {
  periodId: '2026-Q2',
  scopeId: 'PILOT-4',
  asOfDate: '2026-06-30',
  value: 0.4,
  target: 0.5,
  unit: 'MtCO2e/yr',
  resultType: 'estimated',
  sourceLabel: 'Synthetic scenario: portfolio estimate',
  coverageNote: 'Portfolio estimate only.',
  provenance: 'synthetic',
};

const intervention: Intervention = {
  id: 'INT-GRID',
  projectId: 'GRID',
  periodId: '2026-Q4',
  triggerCode: 'CRITICAL_MILESTONE_OVERDUE_90',
  evidenceIds: ['GRID-M3'],
  reason: 'Critical milestone 95 days overdue at the snapshot.',
  proposedAction: 'Escalate and confirm revised dates.',
  actionOwnerRole: 'Grid delivery lead',
  decisionAuthorityRole: 'Policy review lead (demo role)',
  dueDate: '2027-01-15',
  status: 'open',
  followUpEvidenceNeeded: 'Revised works schedule.',
  statusLabel: 'Open / proposed',
  provenance: 'synthetic',
};

const ok = (schema: ZodTypeAny, value: unknown) => schema.safeParse(value).success;

/** Copy of `record` with `key` removed (the key becomes undefined/missing). */
function without(record: object, key: string): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...record };
  delete copy[key];
  return copy;
}

// ---------- Tests ----------

describe('valid records pass', () => {
  it.each([
    ['Period', PeriodSchema, period],
    ['Project', ProjectSchema, project],
    ['Milestone', MilestoneSchema, milestone],
    ['ProjectSnapshot', ProjectSnapshotSchema, snapshot],
    ['MetricObservation', MetricObservationSchema, observation],
    ['PortfolioTrendPoint', PortfolioTrendPointSchema, trendPoint],
    ['Intervention', InterventionSchema, intervention],
  ] as const)('%s', (_name, schema, value) => {
    expect(ok(schema, value)).toBe(true);
  });

  it('a whole seed', () => {
    const seed = {
      periods: [period],
      projects: [project],
      milestones: [milestone],
      snapshots: [snapshot],
      observations: [observation],
      trend: [trendPoint],
      interventions: [intervention],
    };
    expect(ok(SeedSchema, seed)).toBe(true);
  });
});

describe('nullable fields: null accepted, missing key rejected (P2)', () => {
  it.each([
    ['Milestone.completedDate', MilestoneSchema, milestone, 'completedDate'],
    ['MetricObservation.value', MetricObservationSchema, observation, 'value'],
    ['MetricObservation.target', MetricObservationSchema, observation, 'target'],
    ['MetricObservation.baselineRef', MetricObservationSchema, observation, 'baselineRef'],
    ['PortfolioTrendPoint.value', PortfolioTrendPointSchema, trendPoint, 'value'],
    ['PortfolioTrendPoint.target', PortfolioTrendPointSchema, trendPoint, 'target'],
  ] as const)('%s', (_name, schema, record, key) => {
    expect(ok(schema, { ...record, [key]: null })).toBe(true);
    expect(ok(schema, without(record, key))).toBe(false);
    expect(ok(schema, { ...record, [key]: undefined })).toBe(false);
  });

  it('non-nullable fields reject null', () => {
    expect(ok(MilestoneSchema, { ...milestone, plannedDate: null })).toBe(false);
    expect(ok(MetricObservationSchema, { ...observation, unit: null })).toBe(false);
    expect(ok(ProjectSnapshotSchema, { ...snapshot, scheduleStatus: null })).toBe(false);
  });

  it('zero stays a real zero; missing must be written as null', () => {
    // A schema cannot tell a real 0 from a 0 that means "missing". The seed writes
    // missing values as null (§6.4) and R3 treats a zero target as "Not available".
    expect(ok(MetricObservationSchema, { ...observation, value: 0 })).toBe(true);
    expect(ok(MetricObservationSchema, { ...observation, value: '' })).toBe(false);
    expect(ok(MetricObservationSchema, { ...observation, value: Number.NaN })).toBe(false);
    expect(ok(MetricObservationSchema, { ...observation, value: Infinity })).toBe(false);
  });
});

describe('formats', () => {
  it.each(['2026-Q1', '2026-Q4', '2027-Q2'])('accepts period ID %s', (id) => {
    expect(ok(PeriodSchema, { ...period, id })).toBe(true);
  });

  it.each(['2026Q4', '2026-Q5', '2026-Q0', '26-Q4', '2026-q4', '2026-Q4 ', ''])(
    'rejects period ID "%s"',
    (id) => {
      expect(ok(PeriodSchema, { ...period, id })).toBe(false);
    },
  );

  it('isCalendarDate accepts real dates and rejects impossible ones', () => {
    expect(isCalendarDate('2026-12-31')).toBe(true);
    expect(isCalendarDate('2028-02-29')).toBe(true);
    expect(isCalendarDate('2026-02-29')).toBe(false);
    expect(isCalendarDate('2026-02-30')).toBe(false);
    expect(isCalendarDate('2026-13-01')).toBe(false);
    expect(isCalendarDate('2026-1-5')).toBe(false);
    expect(isCalendarDate('2026-12-31T00:00:00Z')).toBe(false);
  });

  it('rejects an impossible date in a record', () => {
    expect(ok(MilestoneSchema, { ...milestone, plannedDate: '2026-09-31' })).toBe(false);
  });

  it('rejects IDs that would break the URL hash (§7)', () => {
    expect(ok(ProjectSchema, { ...project, id: 'GRID/1' })).toBe(false);
    expect(ok(ProjectSchema, { ...project, id: 'grid upgrade' })).toBe(false);
    expect(ok(ProjectSchema, { ...project, id: '' })).toBe(false);
  });

  it('rejects empty required text', () => {
    expect(ok(ProjectSchema, { ...project, name: '' })).toBe(false);
  });
});

describe('enums, provenance and strictness', () => {
  it('rejects values outside each enum', () => {
    expect(ok(ProjectSnapshotSchema, { ...snapshot, scheduleStatus: 'late' })).toBe(false);
    expect(ok(ProjectSnapshotSchema, { ...snapshot, outcomeStatus: 'not_assessable' })).toBe(false);
    expect(ok(MetricObservationSchema, { ...observation, direction: 'higher' })).toBe(false);
    expect(ok(MetricObservationSchema, { ...observation, validationStatus: 'pending' })).toBe(
      false,
    );
    expect(ok(InterventionSchema, { ...intervention, triggerCode: 'MILESTONE_OVERDUE_90' })).toBe(
      false,
    );
  });

  it('accepts not_applicable as an outcome status', () => {
    expect(ok(ProjectSnapshotSchema, { ...snapshot, outcomeStatus: 'not_applicable' })).toBe(true);
  });

  it('requires provenance "synthetic" on every record (§16)', () => {
    expect(ok(ProjectSchema, { ...project, provenance: 'official' })).toBe(false);
    expect(ok(ProjectSchema, without(project, 'provenance'))).toBe(false);
    expect(ok(PeriodSchema, without(period, 'provenance'))).toBe(false);
  });

  it('rejects unknown keys', () => {
    expect(ok(ProjectSchema, { ...project, nmae: 'typo' })).toBe(false);
  });
});

describe('interventions', () => {
  it('statusLabel must match status', () => {
    expect(ok(InterventionSchema, { ...intervention, statusLabel: 'Closed' })).toBe(false);
    expect(
      ok(InterventionSchema, { ...intervention, status: 'closed', statusLabel: 'Closed' }),
    ).toBe(true);
  });

  it('must cite at least one evidence record', () => {
    expect(ok(InterventionSchema, { ...intervention, evidenceIds: [] })).toBe(false);
  });
});

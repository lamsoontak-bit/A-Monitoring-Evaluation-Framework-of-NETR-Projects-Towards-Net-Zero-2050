// Seed loader (Architecture §5, §6, §13). Pure: takes the seven raw files, validates them
// with the Zod schemas, checks every cross-reference, and returns indexed lookups.
//
// Swappable source (§17): anything that can produce `RawSeedFiles` (bundled JSON today,
// a data adapter later) goes through the same `loadSeed`, so schemas stay the contract.
import { SeedSchema } from './schemas';
import type {
  Intervention,
  MetricObservation,
  Milestone,
  Period,
  PeriodId,
  PortfolioTrendPoint,
  Project,
  ProjectSnapshot,
  Seed,
} from './types';

export type SeedKey = keyof Seed;

/** Where each part of the seed lives, used to name the file in error messages. */
export const SEED_FILES = {
  periods: 'data/periods.json',
  projects: 'data/projects.json',
  milestones: 'data/milestones.json',
  snapshots: 'data/project-snapshots.json',
  observations: 'data/metric-observations.json',
  trend: 'data/portfolio-trend.json',
  interventions: 'data/interventions.json',
} as const satisfies Record<SeedKey, string>;

/** Unvalidated input: one entry per seed file. */
export type RawSeedFiles = Record<SeedKey, unknown>;

export interface SeedIssue {
  file: string;
  /** Human-readable record label, e.g. `INT-SOL` or `SOL @ 2026-Q4`. */
  record: string;
  field: string | null;
  message: string;
}

export class SeedValidationError extends Error {
  readonly issues: readonly SeedIssue[];

  constructor(issues: readonly SeedIssue[]) {
    super(
      `Seed validation failed (${issues.length} issue${issues.length === 1 ? '' : 's'}):\n` +
        issues.map(formatIssue).join('\n'),
    );
    this.name = 'SeedValidationError';
    this.issues = issues;
  }
}

export function formatIssue(issue: SeedIssue): string {
  const field = issue.field ? ` › ${issue.field}` : '';
  return `- ${issue.file} › ${issue.record}${field}: ${issue.message}`;
}

/** Validated seed plus lookups. Every period key is present in the by-period maps. */
export interface IndexedSeed extends Seed {
  periodsById: ReadonlyMap<PeriodId, Period>;
  projectsById: ReadonlyMap<string, Project>;
  milestonesById: ReadonlyMap<string, Milestone>;
  observationsById: ReadonlyMap<string, MetricObservation>;
  interventionsById: ReadonlyMap<string, Intervention>;
  milestonesByProject: ReadonlyMap<string, readonly Milestone[]>;
  snapshotsByPeriod: ReadonlyMap<PeriodId, readonly ProjectSnapshot[]>;
  observationsByPeriod: ReadonlyMap<PeriodId, readonly MetricObservation[]>;
  interventionsByPeriod: ReadonlyMap<PeriodId, readonly Intervention[]>;
  trendByPeriod: ReadonlyMap<PeriodId, PortfolioTrendPoint>;
}

/** Validate, check integrity and index. Throws `SeedValidationError` listing every issue. */
export function loadSeed(raw: RawSeedFiles): IndexedSeed {
  const parsed = SeedSchema.safeParse(raw);
  if (!parsed.success) {
    throw new SeedValidationError(
      parsed.error.issues.map((issue) => {
        const [key, index, ...rest] = issue.path;
        return describeAt(raw, key, index, rest.join('.') || null, issue.message);
      }),
    );
  }
  const seed = parsed.data;
  const issues = checkIntegrity(seed);
  if (issues.length > 0) throw new SeedValidationError(issues);
  return index(seed);
}

// ---------- Integrity checks (§6.3 relationships, §13 seed validation) ----------

export function checkIntegrity(seed: Seed): SeedIssue[] {
  const issues: SeedIssue[] = [];
  const add = (key: SeedKey, record: string, field: string | null, message: string) =>
    issues.push({ file: SEED_FILES[key], record, field, message });

  // Unique IDs within each file.
  const idSets = {
    periods: uniqueIds('periods', seed.periods, add),
    projects: uniqueIds('projects', seed.projects, add),
    milestones: uniqueIds('milestones', seed.milestones, add),
    observations: uniqueIds('observations', seed.observations, add),
    interventions: uniqueIds('interventions', seed.interventions, add),
  };
  const periods = new Map(seed.periods.map((p) => [p.id, p]));
  const observations = new Map(seed.observations.map((o) => [o.id, o]));
  const milestones = new Map(seed.milestones.map((m) => [m.id, m]));

  const needProject = (key: SeedKey, record: string, field: string, id: string) => {
    if (!idSets.projects.has(id)) add(key, record, field, `Unknown project "${id}"`);
  };
  const needPeriod = (key: SeedKey, record: string, id: PeriodId) => {
    const period = periods.get(id);
    if (!period) {
      add(key, record, 'periodId', `Unknown period "${id}"`);
    } else if (key !== 'trend' && !period.hasProjectDetail) {
      // P2: earlier periods never carry (or reuse) project detail.
      add(key, record, 'periodId', `Period "${id}" has no project detail, so it cannot hold this record`);
    }
  };

  for (const m of seed.milestones) needProject('milestones', m.id, 'projectId', m.projectId);

  const snapshotKeys = new Set<string>();
  for (const s of seed.snapshots) {
    const label = snapshotLabel(s);
    if (snapshotKeys.has(label)) add('snapshots', label, null, 'Duplicate snapshot for this project and period');
    snapshotKeys.add(label);
    needProject('snapshots', label, 'projectId', s.projectId);
    needPeriod('snapshots', label, s.periodId);

    const primary = observations.get(s.primaryOutcomeMetricId);
    if (!primary) {
      add('snapshots', label, 'primaryOutcomeMetricId', `Unknown observation "${s.primaryOutcomeMetricId}"`);
    } else if (primary.projectId !== s.projectId || primary.periodId !== s.periodId) {
      add(
        'snapshots',
        label,
        'primaryOutcomeMetricId',
        `"${primary.id}" belongs to ${primary.projectId} @ ${primary.periodId}, not this snapshot`,
      );
    } else if (primary.metricType !== 'outcome') {
      add('snapshots', label, 'primaryOutcomeMetricId', `"${primary.id}" has metric type "${primary.metricType}"; a primary outcome must be an outcome metric`);
    }

    for (const dep of s.dependencyProjectIds) {
      if (dep === s.projectId) add('snapshots', label, 'dependencyProjectIds', 'A project cannot depend on itself');
      else needProject('snapshots', label, 'dependencyProjectIds', dep);
    }
  }

  for (const o of seed.observations) {
    needProject('observations', o.id, 'projectId', o.projectId);
    needPeriod('observations', o.id, o.periodId);
  }

  const trendPeriods = new Set<string>();
  for (const t of seed.trend) {
    if (trendPeriods.has(t.periodId)) add('trend', t.periodId, 'periodId', 'Duplicate trend point for this period');
    trendPeriods.add(t.periodId);
    needPeriod('trend', t.periodId, t.periodId);
  }
  // §6.3: every period has exactly one trend point.
  for (const p of seed.periods) {
    if (!trendPeriods.has(p.id)) add('trend', p.id, null, `Missing trend point for period "${p.id}"`);
  }

  for (const i of seed.interventions) {
    needProject('interventions', i.id, 'projectId', i.projectId);
    needPeriod('interventions', i.id, i.periodId);
    for (const evidenceId of i.evidenceIds) {
      const evidence = observations.get(evidenceId) ?? milestones.get(evidenceId);
      if (!evidence) {
        add('interventions', i.id, 'evidenceIds', `Unknown evidence "${evidenceId}" (not an observation or milestone ID)`);
      } else if (evidence.projectId !== i.projectId) {
        add('interventions', i.id, 'evidenceIds', `Evidence "${evidenceId}" belongs to project ${evidence.projectId}, not ${i.projectId}`);
      }
    }
  }

  return issues;
}

// ---------- Indexing ----------

function index(seed: Seed): IndexedSeed {
  const byPeriod = <T extends { periodId: PeriodId }>(rows: readonly T[]) => {
    const map = new Map<PeriodId, T[]>(seed.periods.map((p) => [p.id, []]));
    for (const row of rows) map.get(row.periodId)?.push(row);
    return map;
  };
  const milestonesByProject = new Map<string, Milestone[]>(seed.projects.map((p) => [p.id, []]));
  for (const m of seed.milestones) milestonesByProject.get(m.projectId)?.push(m);

  return {
    ...seed,
    periodsById: new Map(seed.periods.map((p) => [p.id, p])),
    projectsById: new Map(seed.projects.map((p) => [p.id, p])),
    milestonesById: new Map(seed.milestones.map((m) => [m.id, m])),
    observationsById: new Map(seed.observations.map((o) => [o.id, o])),
    interventionsById: new Map(seed.interventions.map((i) => [i.id, i])),
    milestonesByProject,
    snapshotsByPeriod: byPeriod(seed.snapshots),
    observationsByPeriod: byPeriod(seed.observations),
    interventionsByPeriod: byPeriod(seed.interventions),
    trendByPeriod: new Map(seed.trend.map((t) => [t.periodId, t])),
  };
}

// ---------- Helpers ----------

function snapshotLabel(s: { projectId: string; periodId: string }): string {
  return `${s.projectId} @ ${s.periodId}`;
}

function uniqueIds(
  key: SeedKey,
  rows: readonly { id: string }[],
  add: (key: SeedKey, record: string, field: string | null, message: string) => void,
): Set<string> {
  const seen = new Set<string>();
  for (const row of rows) {
    if (seen.has(row.id)) add(key, row.id, 'id', 'Duplicate ID');
    seen.add(row.id);
  }
  return seen;
}

function isSeedKey(value: unknown): value is SeedKey {
  return typeof value === 'string' && value in SEED_FILES;
}

/** Turn a Zod issue path into a file + record label, reading the raw record for its ID. */
function describeAt(
  raw: RawSeedFiles,
  key: unknown,
  index: unknown,
  field: string | null,
  message: string,
): SeedIssue {
  if (!isSeedKey(key)) {
    return { file: 'seed', record: String(key ?? '(root)'), field, message };
  }
  const file = SEED_FILES[key];
  if (typeof index !== 'number') return { file, record: '(whole file)', field, message };
  const rows = raw[key];
  const row: unknown = Array.isArray(rows) ? rows[index] : undefined;
  return { file, record: recordLabel(row, index), field, message };
}

function recordLabel(row: unknown, index: number): string {
  if (row && typeof row === 'object') {
    const r = row as Record<string, unknown>;
    if (typeof r.id === 'string' && r.id) return r.id;
    if (typeof r.projectId === 'string' && typeof r.periodId === 'string') {
      return snapshotLabel({ projectId: r.projectId, periodId: r.periodId });
    }
    if (typeof r.periodId === 'string') return r.periodId;
  }
  return `record #${index + 1}`;
}

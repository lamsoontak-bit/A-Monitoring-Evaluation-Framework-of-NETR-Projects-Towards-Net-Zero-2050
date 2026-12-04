// Calculation rules R1–R4 (Architecture §8). Pure functions at full precision:
// nothing here rounds. Rounding and wording live only in format.ts.
import type { Direction, MetricObservation, PeriodId, Project, ProjectSnapshot, TimeBasis } from './types';

// ---------- R1 On schedule ----------

export interface ScheduleCount {
  /** Projects in scope whose snapshot says `on_schedule`. */
  count: number;
  /** Projects in scope. */
  total: number;
  /** Projects in scope with no snapshot. Their status is never inferred (P2). */
  missing: number;
}

/**
 * R1: counts `on_schedule` among the projects in `scope`. Pass the snapshots of one period.
 * `unknown`, `at_risk` and `delayed` are not on schedule; a missing snapshot is reported as
 * missing, not guessed.
 */
export function countOnSchedule(
  snapshots: readonly ProjectSnapshot[],
  scope: readonly string[],
): ScheduleCount {
  const inScope = new Set(scope);
  const byProject = new Map<string, ProjectSnapshot>();
  for (const s of snapshots) if (inScope.has(s.projectId)) byProject.set(s.projectId, s);

  let count = 0;
  for (const s of byProject.values()) if (s.scheduleStatus === 'on_schedule') count += 1;
  return { count, total: inScope.size, missing: inScope.size - byProject.size };
}

// ---------- R2 Outcome gaps and risks ----------

export interface OutcomeIssues {
  /** Project IDs with `below_target`, in snapshot order. */
  belowTarget: string[];
  /** Project IDs with `at_risk`, in snapshot order. */
  atRisk: string[];
  /** Distinct projects in either list. */
  count: number;
}

/**
 * R2: distinct projects whose outcome is `below_target` or `at_risk`, as separate lists.
 * Reads `outcomeStatus` only; schedule status never affects the result (P1).
 */
export function countOutcomeIssues(snapshots: readonly ProjectSnapshot[]): OutcomeIssues {
  const belowTarget: string[] = [];
  const atRisk: string[] = [];
  for (const { projectId, outcomeStatus } of snapshots) {
    if (outcomeStatus === 'below_target' && !belowTarget.includes(projectId)) belowTarget.push(projectId);
    if (outcomeStatus === 'at_risk' && !atRisk.includes(projectId)) atRisk.push(projectId);
  }
  return { belowTarget, atRisk, count: new Set([...belowTarget, ...atRisk]).size };
}

// ---------- R3 Target attainment ----------

/**
 * R3: `value / target × 100` for a comparable higher-is-better measure with a positive target.
 * Returns `null` (shown as "Not available") for a missing value or target, a zero or negative
 * target, a non-finite input, or a lower-is-better measure.
 */
export function attainment(
  value: number | null,
  target: number | null,
  direction: Direction,
): number | null {
  if (value === null || target === null) return null;
  if (!Number.isFinite(value) || !Number.isFinite(target)) return null;
  if (direction !== 'higher_is_better' || target <= 0) return null;
  return (value / target) * 100;
}

// ---------- R4 Shortfall ----------

/**
 * R4: `target − value`. Positive is a shortfall, negative an exceedance, zero on target.
 * `null` if either input is missing.
 */
export function shortfall(value: number | null, target: number | null): number | null {
  if (value === null || target === null) return null;
  if (!Number.isFinite(value) || !Number.isFinite(target)) return null;
  return target - value;
}

// ---------- R5 Aggregation ----------

export interface EmissionsContribution {
  projectId: string;
  value: number;
  target: number | null;
}

export type EmissionsAggregate =
  | {
      /** `complete`: every counted project contributed. `partial`: some are missing. */
      state: 'complete' | 'partial';
      total: number;
      /** Sum of targets, or null if any contributor has no target. */
      target: number | null;
      unit: string;
      timeBasis: TimeBasis;
      periodId: PeriodId;
      contributions: EmissionsContribution[];
      /** Enabling projects left out so their benefit is not counted twice. */
      excluded: string[];
      /** Counted projects with no emissions observation or a null value. */
      missing: string[];
    }
  | {
      /** Inputs can't be added up: nothing is summed. */
      state: 'refused';
      total: null;
      reason: string;
      excluded: string[];
      missing: string[];
    }
  | {
      /** No counted project has an emissions value. */
      state: 'empty';
      total: null;
      excluded: string[];
      missing: string[];
    };

/**
 * R5: adds emissions estimates only when unit, time basis, period (scope) and attribution all
 * match. Leaves out `enabling_excluded` projects, and flags counted projects with no value as
 * missing (result `partial`). Pass the observations of one period; other metric types are ignored.
 */
export function aggregateEmissions(
  observations: readonly MetricObservation[],
  projects: readonly Project[],
): EmissionsAggregate {
  const byId = new Map(projects.map((p) => [p.id, p]));
  const emissions = observations.filter((o) => o.metricType === 'emissions');

  const excluded = projects.filter((p) => p.emissionsTreatment === 'enabling_excluded').map((p) => p.id);
  const unattributed = emissions.filter((o) => !byId.has(o.projectId)).map((o) => o.id);
  const included = emissions.filter((o) => byId.get(o.projectId)?.emissionsTreatment === 'counted');
  const withValue = included.filter((o): o is MetricObservation & { value: number } => o.value !== null);

  const counted = projects.filter((p) => p.emissionsTreatment === 'counted').map((p) => p.id);
  const contributing = new Set(withValue.map((o) => o.projectId));
  const missing = counted.filter((id) => !contributing.has(id));

  const refuse = (reason: string): EmissionsAggregate => ({ state: 'refused', total: null, reason, excluded, missing });
  if (unattributed.length > 0) return refuse(`No matching project for ${unattributed.join(', ')}`);

  const distinct = <K extends keyof MetricObservation>(key: K) => [...new Set(withValue.map((o) => o[key]))];
  const units = distinct('unit');
  const bases = distinct('timeBasis');
  const periods = distinct('periodId');
  if (units.length > 1) return refuse(`Mixed units (${units.join(', ')}); values are not added`);
  if (bases.length > 1) return refuse(`Mixed time bases (${bases.join(', ')}); values are not added`);
  if (periods.length > 1) return refuse(`Mixed periods (${periods.join(', ')}); values are not added`);
  if (new Set(withValue.map((o) => o.projectId)).size !== withValue.length) {
    return refuse('More than one emissions value for a project; values are not added');
  }

  const first = withValue[0];
  if (!first) return { state: 'empty', total: null, excluded, missing };

  const contributions = withValue.map((o) => ({ projectId: o.projectId, value: o.value, target: o.target }));
  const targets = contributions.map((c) => c.target);
  return {
    state: missing.length > 0 ? 'partial' : 'complete',
    total: contributions.reduce((sum, c) => sum + c.value, 0),
    target: targets.every((x): x is number => x !== null) ? targets.reduce((a, b) => a + b, 0) : null,
    unit: first.unit,
    timeBasis: first.timeBasis,
    periodId: first.periodId,
    contributions,
    excluded,
    missing,
  };
}

// Calculation rules R1–R4 (Architecture §8). Pure functions at full precision:
// nothing here rounds. Rounding and wording live only in format.ts.
// R5 (aggregation) is added in T07.
import type { Direction, ProjectSnapshot } from './types';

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

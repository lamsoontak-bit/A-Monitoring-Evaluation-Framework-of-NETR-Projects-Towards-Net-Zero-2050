// Trigger rules R6a–R6c (Architecture §8). Pure functions. They raise alerts and check the
// seeded interventions against them; they never create, edit or remove an intervention (P5).
import { attainment } from './calculations';
import type {
  Intervention,
  IsoDate,
  MetricObservation,
  Milestone,
  Period,
  PeriodId,
  TriggerCode,
} from './types';

export const OUTCOME_THRESHOLD = 0.9;
export const OVERDUE_LIMIT_DAYS = 90;

// ---------- Dates ----------

/** Whole calendar days from `from` to `to` (negative if `to` is earlier), in UTC (§8). */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((utcDay(to) - utcDay(from)) / 86_400_000);
}

function utcDay(iso: IsoDate): number {
  return Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
}

// ---------- R6a Outcome trigger ----------

/**
 * R6a: fires when a comparable higher-is-better outcome with a positive target is strictly
 * below `threshold` of its target. Exactly at the threshold does not fire. Missing values,
 * zero targets and lower-is-better measures never fire (attainment is "Not available").
 */
export function outcomeBelowThreshold(obs: MetricObservation, threshold = OUTCOME_THRESHOLD): boolean {
  if (obs.metricType !== 'outcome') return false;
  if (attainment(obs.value, obs.target, obs.direction) === null) return false;
  // Compare the ratio directly: 90 / 100 === 0.9 exactly, whereas 0.9 * 100 is 90.00000000000001.
  return (obs.value as number) / (obs.target as number) < threshold;
}

// ---------- R6b Overdue trigger ----------

/**
 * Days a milestone is overdue at the snapshot date, or `null` if it was complete by then.
 * Zero or negative means not yet due. Always measured to `asOfDate`, never to today.
 */
export function daysOverdue(ms: Milestone, asOfDate: IsoDate): number | null {
  if (ms.completedDate !== null && daysBetween(ms.completedDate, asOfDate) >= 0) return null;
  return daysBetween(ms.plannedDate, asOfDate);
}

/** R6b: an incomplete critical milestone more than `limitDays` past its planned date. */
export function criticalMilestoneOverdue(
  ms: Milestone,
  asOfDate: IsoDate,
  limitDays = OVERDUE_LIMIT_DAYS,
): boolean {
  if (!ms.critical) return false;
  const days = daysOverdue(ms, asOfDate);
  return days !== null && days > limitDays;
}

// ---------- Alerts ----------

export type Alert =
  | {
      triggerCode: 'OUTCOME_BELOW_90';
      projectId: string;
      periodId: PeriodId;
      evidenceId: string;
      /** Full-precision attainment, % of target. */
      attainment: number;
    }
  | {
      triggerCode: 'CRITICAL_MILESTONE_OVERDUE_90';
      projectId: string;
      periodId: PeriodId;
      evidenceId: string;
      daysOverdue: number;
    };

/**
 * Runs R6a on the period's outcome observations and R6b on the milestones at the period's
 * snapshot date. Periods without project detail raise nothing (P2: no reuse of Q4 detail).
 */
export function evaluateTriggers(
  period: Period,
  observations: readonly MetricObservation[],
  milestones: readonly Milestone[],
): Alert[] {
  if (!period.hasProjectDetail) return [];
  const alerts: Alert[] = [];
  for (const o of observations) {
    if (o.periodId !== period.id || !outcomeBelowThreshold(o)) continue;
    const pct = attainment(o.value, o.target, o.direction);
    if (pct !== null) {
      alerts.push({ triggerCode: 'OUTCOME_BELOW_90', projectId: o.projectId, periodId: period.id, evidenceId: o.id, attainment: pct });
    }
  }
  for (const m of milestones) {
    if (!criticalMilestoneOverdue(m, period.asOfDate)) continue;
    const days = daysOverdue(m, period.asOfDate);
    if (days !== null) {
      alerts.push({
        triggerCode: 'CRITICAL_MILESTONE_OVERDUE_90',
        projectId: m.projectId,
        periodId: period.id,
        evidenceId: m.id,
        daysOverdue: days,
      });
    }
  }
  return alerts;
}

// ---------- R6c Grouping and check ----------

export interface AlertGroup {
  projectId: string;
  periodId: PeriodId;
  triggerCode: TriggerCode;
  evidenceIds: string[];
  alerts: Alert[];
}

/** R6c: one group per project, period and trigger code; repeated alerts merge. */
export function groupAlerts(alerts: readonly Alert[]): AlertGroup[] {
  const groups = new Map<string, AlertGroup>();
  for (const alert of alerts) {
    const key = `${alert.projectId}|${alert.periodId}|${alert.triggerCode}`;
    const group = groups.get(key) ?? {
      projectId: alert.projectId,
      periodId: alert.periodId,
      triggerCode: alert.triggerCode,
      evidenceIds: [],
      alerts: [],
    };
    if (!group.evidenceIds.includes(alert.evidenceId)) group.evidenceIds.push(alert.evidenceId);
    group.alerts.push(alert);
    groups.set(key, group);
  }
  return [...groups.values()];
}

export type RuleCheck =
  | { status: 'confirmed'; message: string; group: AlertGroup }
  | { status: 'not_confirmed'; message: string };

export const RULE_CHECK_CONFIRMED = 'Rule check confirms trigger';

/**
 * R6c: checks a seeded intervention against the grouped alerts. Confirmed when an alert group
 * has the same project, period and trigger code and covers every cited evidence ID; otherwise
 * a validation note says why. Reads only: the intervention is never changed (P5).
 */
export function checkIntervention(intervention: Intervention, groups: readonly AlertGroup[]): RuleCheck {
  const group = groups.find(
    (g) =>
      g.projectId === intervention.projectId &&
      g.periodId === intervention.periodId &&
      g.triggerCode === intervention.triggerCode,
  );
  if (!group) {
    return {
      status: 'not_confirmed',
      message: `Validation note: no ${intervention.triggerCode} alert for ${intervention.projectId} in ${intervention.periodId}`,
    };
  }
  const unconfirmed = intervention.evidenceIds.filter((id) => !group.evidenceIds.includes(id));
  if (unconfirmed.length > 0) {
    return {
      status: 'not_confirmed',
      message: `Validation note: cited evidence ${unconfirmed.join(', ')} did not trigger ${intervention.triggerCode}`,
    };
  }
  return { status: 'confirmed', message: RULE_CHECK_CONFIRMED, group };
}

// View-model builders, one per view (Architecture §8, §9). Views render these and compute
// nothing themselves (§5). Earlier periods without project detail return `not_available`
// for every project-level figure; Q4 detail is never carried back (P2).
import { aggregateEmissions, attainment, countOnSchedule, countOutcomeIssues, shortfall } from './calculations';
import { evidenceLabel, evidenceNote, evidenceState, type EvidenceState } from './evidence';
import {
  CONFIDENCE_LABELS,
  decimalsFor,
  formatCount,
  formatDate,
  formatNumber,
  formatPercent,
  formatShortfall,
  formatTrigger,
  formatUnit,
  formatValueOfTarget,
  OUTCOME_LABELS,
  RESULT_TYPE_LABELS,
  SCHEDULE_LABELS,
  STATE_TEXT,
  VALIDATION_LABELS,
} from './format';
import type { IndexedSeed } from './loadSeed';
import {
  checkIntervention,
  daysBetween,
  daysOverdue,
  evaluateTriggers,
  groupAlerts,
  OUTCOME_THRESHOLD,
  type RuleCheck,
} from './triggers';
import type {
  Intervention,
  MetricObservation,
  Milestone,
  OutcomeStatus,
  Period,
  PeriodId,
  Project,
  ProjectSnapshot,
  ScheduleStatus,
} from './types';

// ---------- Shared shapes ----------

export const NO_PROJECT_DETAIL = 'No project detail for this period';

/** A figure that is either present or explicitly not available (never zero). */
export type Available<T> = { state: 'value'; value: T } | { state: 'not_available'; reason: string };

const value = <T>(v: T): Available<T> => ({ state: 'value', value: v });
const notAvailable = <T>(reason = NO_PROJECT_DETAIL): Available<T> => ({ state: 'not_available', reason });

export interface PeriodInfo {
  id: PeriodId;
  label: string;
  asOfDate: string;
  asOfText: string;
  hasProjectDetail: boolean;
  /** "Pilot portfolio · 2026 Q4" (ScopeLabel, §10). */
  scopeLabel: string;
}

export interface ProjectRef {
  projectId: string;
  name: string;
  /** "Solar", "Grid": lever without the bracketed note. */
  shortName: string;
}

function periodInfo(p: Period): PeriodInfo {
  return {
    id: p.id,
    label: p.label,
    asOfDate: p.asOfDate,
    asOfText: formatDate(p.asOfDate),
    hasProjectDetail: p.hasProjectDetail,
    scopeLabel: `Pilot portfolio · ${p.label}`,
  };
}

function ref(p: Project): ProjectRef {
  return { projectId: p.id, name: p.name, shortName: p.lever.replace(/\s*\(.*\)$/, '') };
}

function getPeriod(seed: IndexedSeed, periodId: PeriodId): Period {
  const period = seed.periodsById.get(periodId);
  if (!period) throw new Error(`Unknown period "${periodId}"`);
  return period;
}

function snapshotsFor(seed: IndexedSeed, period: Period): readonly ProjectSnapshot[] {
  return period.hasProjectDetail ? (seed.snapshotsByPeriod.get(period.id) ?? []) : [];
}

function refsFor(seed: IndexedSeed, ids: readonly string[]): ProjectRef[] {
  return ids.flatMap((id) => {
    const p = seed.projectsById.get(id);
    return p ? [ref(p)] : [];
  });
}

/** "64 of 100 GWh exported (64%)"-style summary of an outcome observation. */
function outcomeSummary(o: MetricObservation | undefined): string {
  if (!o) return STATE_TEXT.notAvailable;
  const pct = attainment(o.value, o.target, o.direction);
  const base = formatValueOfTarget(o.value, o.target, o.unit);
  return pct === null ? base : `${base} (${formatPercent(pct)})`;
}

// ---------- Portfolio Overview (§9.1) ----------

export interface TrendRow {
  periodId: PeriodId;
  label: string;
  value: number | null;
  target: number | null;
  attainmentPct: number | null;
  valueText: string;
  targetText: string;
  percentText: string;
  selected: boolean;
}

export interface AlertItem extends ProjectRef {
  scheduleStatus: ScheduleStatus;
  scheduleLabel: string;
  outcomeStatus: OutcomeStatus;
  outcomeLabel: string;
  physicalOutputSummary: string;
  outcomeSummary: string;
  riskSummary: string;
  daysOverdue: number | null;
}

export interface OverviewViewModel {
  period: PeriodInfo;
  projectCount: number;
  headline: string;
  /** Shown for periods without project detail (artboard 2). */
  coverageNote: string | null;
  latestPeriodId: PeriodId;
  onSchedule: Available<{ count: number; total: number; text: string; delayed: ProjectRef[] }>;
  onScheduleNote: string;
  outcomeIssues: Available<{
    count: number;
    total: number;
    text: string;
    belowTarget: ProjectRef[];
    atRisk: ProjectRef[];
    detailText: string;
  }>;
  outcomeIssuesNote: string;
  emissions: {
    value: number | null;
    target: number | null;
    attainmentPct: number | null;
    shortfall: number | null;
    valueText: string;
    targetText: string;
    unitText: string;
    percentText: string;
    shortfallText: string;
    resultTypeLabel: string;
  };
  openInterventions: Available<{ count: number; firstDueText: string | null }>;
  openInterventionsNote: string;
  trend: TrendRow[];
  trendSummary: string;
  alerts: AlertItem[];
  summaryWarning: string | null;
  breakdown: Available<{
    state: 'complete' | 'partial';
    contributions: (ProjectRef & {
      value: number;
      valueText: string;
      target: number | null;
      targetText: string;
      /** e.g. "0.18 below", "on target" (R4 wording). */
      shortfallText: string;
      meetsTarget: boolean;
    })[];
    gap: number | null;
    gapText: string;
    totalText: string;
    targetText: string;
    excluded: ProjectRef[];
    missing: ProjectRef[];
  }>;
}

export function selectOverview(seed: IndexedSeed, periodId: PeriodId): OverviewViewModel {
  const period = getPeriod(seed, periodId);
  const info = periodInfo(period);
  const scope = seed.projects.map((p) => p.id);
  const snapshots = snapshotsFor(seed, period);
  const detail = period.hasProjectDetail;
  const latest = seed.periods[seed.periods.length - 1] ?? period;

  // Emissions KPI from the portfolio trend point (R3, R4).
  const point = seed.trendByPeriod.get(period.id);
  const unit = point?.unit ?? 'MtCO2e/yr';
  const dp = decimalsFor(unit);
  const pct = point ? attainment(point.value, point.target, 'higher_is_better') : null;
  const gap = point ? shortfall(point.value, point.target) : null;
  const emissions = {
    value: point?.value ?? null,
    target: point?.target ?? null,
    attainmentPct: pct,
    shortfall: gap,
    valueText: point?.value == null ? STATE_TEXT.notAvailable : formatNumber(point.value, dp),
    targetText: point?.target == null ? STATE_TEXT.notAvailable : formatNumber(point.target, dp),
    unitText: formatUnit(unit),
    percentText: formatPercent(pct),
    shortfallText: formatShortfall(gap, dp),
    resultTypeLabel: point ? RESULT_TYPE_LABELS[point.resultType] : STATE_TEXT.notAvailable,
  };

  // R1, R2.
  const r1 = countOnSchedule(snapshots, scope);
  const r2 = countOutcomeIssues(snapshots);
  const delayed = refsFor(
    seed,
    snapshots.filter((s) => s.scheduleStatus !== 'on_schedule').map((s) => s.projectId),
  );

  const open = (seed.interventionsByPeriod.get(period.id) ?? []).filter((i) => i.status !== 'closed');
  const firstDue = open.map((i) => i.dueDate).sort()[0];

  // Alerts: projects with an outcome gap or risk, in snapshot order.
  const alerts: AlertItem[] = detail
    ? snapshots
        .filter((s) => s.outcomeStatus === 'below_target' || s.outcomeStatus === 'at_risk')
        .flatMap((s) => {
          const p = seed.projectsById.get(s.projectId);
          if (!p) return [];
          const overdue = (seed.milestonesByProject.get(p.id) ?? [])
            .filter((m) => m.critical)
            .map((m) => daysOverdue(m, period.asOfDate))
            .filter((d): d is number => d !== null && d > 0);
          return [
            {
              ...ref(p),
              scheduleStatus: s.scheduleStatus,
              scheduleLabel: SCHEDULE_LABELS[s.scheduleStatus],
              outcomeStatus: s.outcomeStatus,
              outcomeLabel: OUTCOME_LABELS[s.outcomeStatus],
              physicalOutputSummary: s.physicalOutputSummary,
              outcomeSummary: outcomeSummary(seed.observationsById.get(s.primaryOutcomeMetricId)),
              riskSummary: s.riskSummary,
              daysOverdue: overdue.length > 0 ? Math.max(...overdue) : null,
            },
          ];
        })
    : [];

  // Breakdown (R5).
  const agg = aggregateEmissions(seed.observationsByPeriod.get(period.id) ?? [], seed.projects);
  const breakdown: OverviewViewModel['breakdown'] =
    detail && (agg.state === 'complete' || agg.state === 'partial')
      ? value({
          state: agg.state,
          contributions: agg.contributions.flatMap((c) => {
            const p = seed.projectsById.get(c.projectId);
            return p
              ? [
                  {
                    ...ref(p),
                    value: c.value,
                    valueText: formatNumber(c.value, decimalsFor(agg.unit)),
                    target: c.target,
                    targetText: c.target === null ? STATE_TEXT.notAvailable : formatNumber(c.target, decimalsFor(agg.unit)),
                    shortfallText: formatShortfall(shortfall(c.value, c.target), decimalsFor(agg.unit)),
                    meetsTarget: c.target !== null && c.value >= c.target,
                  },
                ]
              : [];
          }),
          gap: agg.target === null ? null : shortfall(agg.total, agg.target),
          gapText: agg.target === null ? STATE_TEXT.notAvailable : formatNumber(Math.max(0, agg.target - agg.total), decimalsFor(agg.unit)),
          totalText: formatNumber(agg.total, decimalsFor(agg.unit)),
          targetText: agg.target === null ? STATE_TEXT.notAvailable : formatNumber(agg.target, decimalsFor(agg.unit)),
          excluded: refsFor(seed, agg.excluded),
          missing: refsFor(seed, agg.missing),
        })
      : notAvailable(detail && agg.state === 'refused' ? agg.reason : NO_PROJECT_DETAIL);

  const pctText = formatPercent(pct);
  const headline = detail
    ? `${scheduleHeadline(r1.count, r1.total)}, ${pct !== null && pct < 100 ? 'but' : 'and'} estimated avoided emissions reach ${pctText} of the demo target`
    : `In ${period.label} the estimate reached ${pctText} of the demo target; project detail was not reported`;

  return {
    period: info,
    projectCount: scope.length,
    headline,
    coverageNote: detail
      ? null
      : 'Project-level data is not available for this period. Only the portfolio estimate and demo target were recorded. Figures from later periods are not carried back, and missing values are not treated as zero.',
    latestPeriodId: latest.id,
    onSchedule: detail
      ? value({ count: r1.count, total: r1.total, text: formatCount(r1.count, r1.total), delayed })
      : notAvailable(),
    onScheduleNote: detail
      ? r1.missing > 0
        ? `Snapshots for ${r1.total - r1.missing} of ${r1.total} projects`
        : 'All projects reported'
      : `No project snapshots recorded (0 of ${scope.length})`,
    outcomeIssues: detail
      ? value({
          count: r2.count,
          total: scope.length,
          text: formatCount(r2.count, scope.length),
          belowTarget: refsFor(seed, r2.belowTarget),
          atRisk: refsFor(seed, r2.atRisk),
          detailText: issuesDetail(refsFor(seed, r2.belowTarget), refsFor(seed, r2.atRisk)),
        })
      : notAvailable(),
    outcomeIssuesNote: 'Outcome status is not inferred from schedule',
    emissions,
    openInterventions: detail ? value({ count: open.length, firstDueText: firstDue ? formatDate(firstDue) : null }) : notAvailable(),
    openInterventionsNote: detail ? 'Open / proposed, awaiting human review' : `No review records for ${period.label}`,
    trend: seed.trend.map((t) => {
      const tp = attainment(t.value, t.target, 'higher_is_better');
      const d = decimalsFor(t.unit);
      return {
        periodId: t.periodId,
        label: seed.periodsById.get(t.periodId)?.label ?? t.periodId,
        value: t.value,
        target: t.target,
        attainmentPct: tp,
        valueText: t.value === null ? STATE_TEXT.notAvailable : formatNumber(t.value, d),
        targetText: t.target === null ? STATE_TEXT.notAvailable : formatNumber(t.target, d),
        percentText: formatPercent(tp),
        selected: t.periodId === period.id,
      };
    }),
    trendSummary: trendSummary(seed, period),
    alerts,
    // Shown with the project alerts, so only for periods with project detail (as in the design).
    summaryWarning:
      detail && pct !== null && pct / 100 < OUTCOME_THRESHOLD
        ? 'Estimate is below 90% of the demo target. This is a summary signal; it does not open a third intervention.'
        : null,
    breakdown,
  };
}

function scheduleHeadline(count: number, total: number): string {
  if (total === 0) return 'No projects are in scope';
  if (count === total) return 'All projects are on schedule';
  if (count * 2 >= total) return 'Projects are mostly on schedule';
  return 'Most projects are not on schedule';
}

function issuesDetail(below: ProjectRef[], atRisk: ProjectRef[]): string {
  const part = (list: ProjectRef[], label: string) =>
    list.length ? `${list.length} ${label} (${list.map((p) => p.shortName).join(', ')})` : null;
  return [part(below, 'below target'), part(atRisk, 'at risk')].filter(Boolean).join(' · ') || 'None';
}

function trendSummary(seed: IndexedSeed, period: Period): string {
  const rows = seed.trend.filter((t) => t.value !== null && t.target !== null);
  const allBelow = rows.length > 0 && rows.every((t) => (t.value as number) < (t.target as number));
  const sel = seed.trendByPeriod.get(period.id);
  const selPct = sel ? formatPercent(attainment(sel.value, sel.target, 'higher_is_better')) : STATE_TEXT.notAvailable;
  const lead = allBelow ? 'The estimate has trailed the demo target in every quarter' : 'Estimate against the demo target by quarter';
  return `${lead}; ${period.label} ${selPct}`;
}

// ---------- Project Performance (§9.2) ----------

export interface ProjectRow extends ProjectRef {
  codeLabel: string;
  schedule: Available<{ status: ScheduleStatus; label: string }>;
  physicalOutput: Available<string>;
  outcome: Available<{ status: OutcomeStatus; label: string; summary: string }>;
  evidence: Available<{ state: EvidenceState; label: string }>;
  dependencyText: string;
}

export interface MilestoneItem {
  id: string;
  name: string;
  critical: boolean;
  plannedText: string;
  completedText: string | null;
  status: 'complete' | 'complete_late' | 'overdue' | 'not_due';
  daysLate: number | null;
  daysOverdue: number | null;
}

export interface EvidenceFields {
  state: EvidenceState;
  label: string;
  note: string | null;
  resultType: string;
  source: string;
  asOfText: string;
  unit: string;
  method: string;
  baseline: string | null;
  confidence: string;
  validation: string;
  owner: string;
}

export interface ProjectDetail extends ProjectRef {
  lever: string;
  region: string;
  ownerRole: string;
  description: string;
  schedule: Available<{ status: ScheduleStatus; label: string }>;
  physicalOutput: Available<string>;
  milestones: MilestoneItem[];
  outcome: Available<{
    status: OutcomeStatus;
    label: string;
    metricName: string;
    valueText: string;
    summary: string;
    attainmentPct: number | null;
    percentText: string;
    shortfallText: string;
    belowReviewThreshold: boolean;
    evidence: EvidenceFields;
  }>;
  emissions:
    | { state: 'value'; valueText: string; targetText: string; percentText: string; evidence: EvidenceFields }
    | { state: 'not_applicable'; text: string; note: string }
    | { state: 'not_available'; reason: string };
  riskSummary: Available<string>;
  dependsOn: (ProjectRef & { scheduleLabel: string; daysOverdue: number | null })[];
  enables: (ProjectRef & { outcomeLabel: string; percentText: string })[];
  intervention: { id: string; statusLabel: string; dueText: string; proposedAction: string } | null;
}

export interface ProjectsViewModel {
  period: PeriodInfo;
  rows: ProjectRow[];
  selected: ProjectDetail | null;
}

export function selectProjects(seed: IndexedSeed, periodId: PeriodId, selectedProjectId: string | null): ProjectsViewModel {
  const period = getPeriod(seed, periodId);
  const snapshots = snapshotsFor(seed, period);
  const byProject = new Map(snapshots.map((s) => [s.projectId, s]));
  const dependents = (id: string) => snapshots.filter((s) => s.dependencyProjectIds.includes(id)).map((s) => s.projectId);

  const rows = seed.projects.map((p): ProjectRow => {
    const s = byProject.get(p.id);
    const o = s ? seed.observationsById.get(s.primaryOutcomeMetricId) : undefined;
    const ev = s ? evidenceState(o, period.asOfDate) : null;
    const dependsOn = s ? refsFor(seed, s.dependencyProjectIds) : [];
    const enables = refsFor(seed, dependents(p.id));
    return {
      ...ref(p),
      codeLabel: `${p.id} · ${p.lever}`,
      schedule: s ? value({ status: s.scheduleStatus, label: SCHEDULE_LABELS[s.scheduleStatus] }) : notAvailable(),
      physicalOutput: s ? value(s.physicalOutputSummary) : notAvailable(),
      outcome: s
        ? value({ status: s.outcomeStatus, label: OUTCOME_LABELS[s.outcomeStatus], summary: outcomeSummary(o) })
        : notAvailable(),
      evidence: s && ev ? value({ state: ev, label: evidenceLabel(ev, o) }) : notAvailable(),
      dependencyText: s
        ? dependencyText(dependsOn, enables)
        : STATE_TEXT.notAvailableForPeriod,
    };
  });

  const project = selectedProjectId ? seed.projectsById.get(selectedProjectId) : undefined;
  return { period: periodInfo(period), rows, selected: project ? projectDetail(seed, period, project, byProject, dependents) : null };
}

function dependencyText(dependsOn: ProjectRef[], enables: ProjectRef[]): string {
  const parts = [
    dependsOn.length ? `Depends on ${dependsOn.map((p) => p.name).join(', ')}` : null,
    enables.length ? `Enables ${enables.map((p) => p.name).join(', ')}` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'None';
}

function evidenceFields(o: MetricObservation, asOfDate: string): EvidenceFields {
  const state = evidenceState(o, asOfDate);
  return {
    state,
    label: evidenceLabel(state, o),
    note: evidenceNote(state, o),
    resultType: RESULT_TYPE_LABELS[o.resultType],
    source: o.sourceLabel,
    asOfText: formatDate(o.asOfDate),
    unit: formatUnit(o.unit),
    method: o.methodNote,
    baseline: o.baselineRef,
    confidence: CONFIDENCE_LABELS[o.confidence],
    validation: VALIDATION_LABELS[o.validationStatus],
    owner: o.evidenceOwnerRole,
  };
}

function milestoneItem(m: Milestone, asOfDate: string): MilestoneItem {
  const base = { id: m.id, name: m.name, critical: m.critical, plannedText: formatDate(m.plannedDate) };
  const overdue = daysOverdue(m, asOfDate);
  if (overdue === null && m.completedDate !== null) {
    // Completed by the snapshot.
    const late = daysBetween(m.plannedDate, m.completedDate);
    return {
      ...base,
      completedText: formatDate(m.completedDate),
      status: late > 0 ? 'complete_late' : 'complete',
      daysLate: late > 0 ? late : null,
      daysOverdue: null,
    };
  }
  const days = overdue ?? 0;
  return {
    ...base,
    completedText: null,
    status: days > 0 ? 'overdue' : 'not_due',
    daysLate: null,
    daysOverdue: days > 0 ? days : null,
  };
}

function projectDetail(
  seed: IndexedSeed,
  period: Period,
  p: Project,
  byProject: Map<string, ProjectSnapshot>,
  dependents: (id: string) => string[],
): ProjectDetail {
  const s = byProject.get(p.id);
  const o = s ? seed.observationsById.get(s.primaryOutcomeMetricId) : undefined;
  const emissionsObs = (seed.observationsByPeriod.get(period.id) ?? []).find(
    (x) => x.projectId === p.id && x.metricType === 'emissions',
  );
  const iv = s ? (seed.interventionsByPeriod.get(period.id) ?? []).find((i) => i.projectId === p.id) : undefined;
  const pct = o ? attainment(o.value, o.target, o.direction) : null;

  let emissions: ProjectDetail['emissions'];
  if (p.emissionsTreatment === 'enabling_excluded') {
    const enabled = refsFor(seed, dependents(p.id)).map((r) => r.name);
    emissions = {
      state: 'not_applicable',
      text: STATE_TEXT.notApplicableEnabling,
      note: `This is an enabling project. It is excluded from the portfolio total so its benefit is not counted twice${enabled.length ? ` with ${enabled.join(', ')}` : ''}. Excluded does not mean zero impact.`,
    };
  } else if (s && emissionsObs) {
    const ep = attainment(emissionsObs.value, emissionsObs.target, emissionsObs.direction);
    emissions = {
      state: 'value',
      valueText: formatValueOfTarget(emissionsObs.value, emissionsObs.target, emissionsObs.unit),
      targetText: emissionsObs.target === null ? STATE_TEXT.notAvailable : formatNumber(emissionsObs.target, decimalsFor(emissionsObs.unit)),
      percentText: formatPercent(ep),
      evidence: evidenceFields(emissionsObs, period.asOfDate),
    };
  } else {
    emissions = { state: 'not_available', reason: NO_PROJECT_DETAIL };
  }

  return {
    ...ref(p),
    lever: p.lever,
    region: p.region,
    ownerRole: p.ownerRole,
    description: p.description,
    schedule: s ? value({ status: s.scheduleStatus, label: SCHEDULE_LABELS[s.scheduleStatus] }) : notAvailable(),
    physicalOutput: s ? value(s.physicalOutputSummary) : notAvailable(),
    // Milestones are timeless records, but their status is only judged at a snapshot with detail.
    milestones: s ? (seed.milestonesByProject.get(p.id) ?? []).map((m) => milestoneItem(m, period.asOfDate)) : [],
    outcome:
      s && o
        ? value({
            status: s.outcomeStatus,
            label: OUTCOME_LABELS[s.outcomeStatus],
            metricName: o.metricName,
            valueText: formatValueOfTarget(o.value, o.target, o.unit),
            summary: outcomeSummary(o),
            attainmentPct: pct,
            percentText: formatPercent(pct),
            shortfallText: formatShortfall(shortfall(o.value, o.target), decimalsFor(o.unit), o.unit),
            belowReviewThreshold: pct !== null && pct / 100 < OUTCOME_THRESHOLD,
            evidence: evidenceFields(o, period.asOfDate),
          })
        : notAvailable(),
    emissions,
    riskSummary: s ? value(s.riskSummary) : notAvailable(),
    dependsOn: s
      ? refsFor(seed, s.dependencyProjectIds).map((d) => {
          const ds = byProject.get(d.projectId);
          const overdue = (seed.milestonesByProject.get(d.projectId) ?? [])
            .filter((m) => m.critical)
            .map((m) => daysOverdue(m, period.asOfDate))
            .filter((x): x is number => x !== null && x > 0);
          return {
            ...d,
            scheduleLabel: ds ? SCHEDULE_LABELS[ds.scheduleStatus] : STATE_TEXT.notAvailable,
            daysOverdue: overdue.length ? Math.max(...overdue) : null,
          };
        })
      : [],
    enables: s
      ? refsFor(seed, dependents(p.id)).map((d) => {
          const ds = byProject.get(d.projectId);
          const dobs = ds ? seed.observationsById.get(ds.primaryOutcomeMetricId) : undefined;
          return {
            ...d,
            outcomeLabel: ds ? OUTCOME_LABELS[ds.outcomeStatus] : STATE_TEXT.notAvailable,
            percentText: dobs ? formatPercent(attainment(dobs.value, dobs.target, dobs.direction)) : STATE_TEXT.notAvailable,
          };
        })
      : [],
    intervention: iv
      ? { id: iv.id, statusLabel: iv.statusLabel, dueText: formatDate(iv.dueDate), proposedAction: iv.proposedAction }
      : null,
  };
}

// ---------- Policy Interventions (§9.3) ----------

export const HUMAN_REVIEW_NOTE =
  'Suggested actions for human review. Decisions are made outside this tool. Nothing here is sent, approved or assigned automatically.';

export const TRIGGER_TITLES = {
  OUTCOME_BELOW_90: 'Outcome below target',
  CRITICAL_MILESTONE_OVERDUE_90: 'Critical milestone overdue',
} as const;

export interface InterventionCard {
  id: string;
  project: ProjectRef;
  title: string;
  statusLabel: string;
  triggerCode: Intervention['triggerCode'];
  triggerText: string;
  reason: string;
  evidence: { id: string; text: string; meta: string }[];
  ruleCheck: RuleCheck;
  proposedAction: string;
  actionOwnerRole: string;
  decisionAuthorityRole: string;
  dueText: string;
  followUpEvidenceNeeded: string;
}

export interface InterventionsViewModel {
  period: PeriodInfo;
  counts: Available<{ open: number; inReview: number; closed: number }>;
  headline: string;
  note: string;
  summaryWarningNote: string | null;
  cards: InterventionCard[];
  selectedInterventionId: string | null;
}

export function selectInterventions(
  seed: IndexedSeed,
  periodId: PeriodId,
  selectedInterventionId: string | null,
): InterventionsViewModel {
  const period = getPeriod(seed, periodId);
  const list = period.hasProjectDetail ? (seed.interventionsByPeriod.get(period.id) ?? []) : [];
  const groups = groupAlerts(evaluateTriggers(period, seed.observationsByPeriod.get(period.id) ?? [], seed.milestones));
  const open = list.filter((i) => i.status === 'open');
  const dueDates = [...new Set(open.map((i) => i.dueDate))];
  const point = seed.trendByPeriod.get(period.id);
  const pct = point ? attainment(point.value, point.target, 'higher_is_better') : null;

  const cards = list.flatMap((iv): InterventionCard[] => {
    const p = seed.projectsById.get(iv.projectId);
    if (!p) return [];
    return [
      {
        id: iv.id,
        project: ref(p),
        title: TRIGGER_TITLES[iv.triggerCode],
        statusLabel: iv.statusLabel,
        triggerCode: iv.triggerCode,
        triggerText: formatTrigger(iv.triggerCode),
        reason: iv.reason,
        evidence: iv.evidenceIds.map((id) => evidenceLine(seed, period, id)),
        ruleCheck: checkIntervention(iv, groups),
        proposedAction: iv.proposedAction,
        actionOwnerRole: iv.actionOwnerRole,
        decisionAuthorityRole: iv.decisionAuthorityRole,
        dueText: formatDate(iv.dueDate),
        followUpEvidenceNeeded: iv.followUpEvidenceNeeded,
      },
    ];
  });

  const headline = !period.hasProjectDetail
    ? `No review records for ${period.label}`
    : open.length === 0
      ? 'No proposed responses await review'
      : `${countWord(open.length)} proposed response${open.length === 1 ? '' : 's'} await${open.length === 1 ? 's' : ''} review${
          dueDates.length === 1 && dueDates[0] ? `, ${open.length > 1 ? 'both ' : ''}due ${formatDate(dueDates[0])}` : ''
        }`;

  return {
    period: periodInfo(period),
    counts: period.hasProjectDetail
      ? value({
          open: list.filter((i) => i.status === 'open').length,
          inReview: list.filter((i) => i.status === 'in_review').length,
          closed: list.filter((i) => i.status === 'closed').length,
        })
      : notAvailable(),
    headline,
    note: HUMAN_REVIEW_NOTE,
    summaryWarningNote:
      period.hasProjectDetail && pct !== null && pct / 100 < OUTCOME_THRESHOLD
        ? `The portfolio result (${formatPercent(pct)} of the demo target) is a summary warning on the overview and does not open a third intervention. Repeated alerts on the same project and issue are grouped into one review record.`
        : null,
    cards,
    selectedInterventionId: cards.some((c) => c.id === selectedInterventionId) ? selectedInterventionId : null,
  };
}

function countWord(n: number): string {
  return ['No', 'One', 'Two', 'Three', 'Four', 'Five'][n] ?? String(n);
}

function evidenceLine(seed: IndexedSeed, period: Period, id: string): { id: string; text: string; meta: string } {
  const o = seed.observationsById.get(id);
  if (o) {
    const pct = attainment(o.value, o.target, o.direction);
    return {
      id,
      text: `${formatValueOfTarget(o.value, o.target, o.unit)} = ${formatPercent(pct)} of target`,
      meta: `${RESULT_TYPE_LABELS[o.resultType].toLowerCase()} ${formatDate(o.asOfDate)} · ${VALIDATION_LABELS[o.validationStatus].toLowerCase()}`,
    };
  }
  const m = seed.milestonesById.get(id);
  if (m) {
    const days = daysOverdue(m, period.asOfDate);
    return {
      id,
      text:
        days === null
          ? `${m.name} planned ${formatDate(m.plannedDate)}, complete`
          : `${m.name} planned ${formatDate(m.plannedDate)}, not complete: ${days} days overdue`,
      meta: `at ${formatDate(period.asOfDate)}`,
    };
  }
  return { id, text: STATE_TEXT.missingEvidence, meta: '' };
}

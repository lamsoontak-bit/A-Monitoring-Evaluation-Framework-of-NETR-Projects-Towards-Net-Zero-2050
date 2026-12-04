// Domain types (Architecture §6.1, §6.2). Pure TypeScript: no React, no Zod.
// Enum values live in `as const` arrays so schemas.ts validates against the same lists.
// `null` always means "missing" and is never turned into zero (P2).

// ---------- Enums (§6.1) ----------

export const SCHEDULE_STATUSES = ['on_schedule', 'at_risk', 'delayed', 'unknown'] as const;
export type ScheduleStatus = (typeof SCHEDULE_STATUSES)[number];

export const OUTCOME_STATUSES = [
  'meets_target',
  'below_target',
  'at_risk',
  'unknown',
  'not_applicable',
] as const;
export type OutcomeStatus = (typeof OUTCOME_STATUSES)[number];

export const RESULT_TYPES = ['reported', 'estimated', 'forecast'] as const;
export type ResultType = (typeof RESULT_TYPES)[number];

export const VALIDATION_STATUSES = ['unvalidated', 'validated', 'stale'] as const;
export type ValidationStatus = (typeof VALIDATION_STATUSES)[number];

export const CONFIDENCE_LEVELS = ['high', 'medium', 'low'] as const;
export type Confidence = (typeof CONFIDENCE_LEVELS)[number];

export const DIRECTIONS = ['higher_is_better', 'lower_is_better'] as const;
export type Direction = (typeof DIRECTIONS)[number];

export const INTERVENTION_STATUSES = ['open', 'in_review', 'closed'] as const;
export type InterventionStatus = (typeof INTERVENTION_STATUSES)[number];

/** The label shown for each intervention status (§6.2 `statusLabel`). */
export const INTERVENTION_STATUS_LABELS = {
  open: 'Open / proposed',
  in_review: 'In review',
  closed: 'Closed',
} as const satisfies Record<InterventionStatus, string>;
export type InterventionStatusLabel = (typeof INTERVENTION_STATUS_LABELS)[InterventionStatus];

export const TRIGGER_CODES = ['OUTCOME_BELOW_90', 'CRITICAL_MILESTONE_OVERDUE_90'] as const;
export type TriggerCode = (typeof TRIGGER_CODES)[number];

export const METRIC_TYPES = ['output', 'outcome', 'emissions'] as const;
export type MetricType = (typeof METRIC_TYPES)[number];

export const TIME_BASES = ['quarter', 'annualised'] as const;
export type TimeBasis = (typeof TIME_BASES)[number];

export const EMISSIONS_TREATMENTS = ['counted', 'enabling_excluded'] as const;
export type EmissionsTreatment = (typeof EMISSIONS_TREATMENTS)[number];

/** Every demo record is synthetic (§16). */
export type Provenance = 'synthetic';

// ---------- Scalar formats ----------

/** Reporting period, e.g. `2026-Q4`. The hash router splits on `/`, never `-` (§7). */
export type PeriodId = `${number}-Q${1 | 2 | 3 | 4}`;
export const PERIOD_ID_PATTERN = /^\d{4}-Q[1-4]$/;

/** Calendar date `YYYY-MM-DD`, compared as whole UTC days (§8). */
export type IsoDate = string;
export const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Record IDs: letters, digits and hyphens only, so they are safe in the URL hash (§7). */
export const RECORD_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9-]*$/;

// ---------- Records (§6.2) ----------

interface Synthetic {
  provenance: Provenance;
}

export interface Period extends Synthetic {
  id: PeriodId;
  label: string;
  /** Snapshot date used for overdue tests (R6b). */
  asOfDate: IsoDate;
  hasProjectDetail: boolean;
}

export interface Project extends Synthetic {
  id: string;
  name: string;
  lever: string;
  region: string;
  ownerRole: string;
  description: string;
  emissionsTreatment: EmissionsTreatment;
}

export interface Milestone extends Synthetic {
  id: string;
  projectId: string;
  name: string;
  plannedDate: IsoDate;
  completedDate: IsoDate | null;
  critical: boolean;
}

export interface ProjectSnapshot extends Synthetic {
  projectId: string;
  periodId: PeriodId;
  scheduleStatus: ScheduleStatus;
  physicalOutputSummary: string;
  primaryOutcomeMetricId: string;
  outcomeStatus: OutcomeStatus;
  riskSummary: string;
  dependencyProjectIds: string[];
}

export interface MetricObservation extends Synthetic {
  id: string;
  projectId: string;
  periodId: PeriodId;
  metricName: string;
  metricType: MetricType;
  unit: string;
  value: number | null;
  target: number | null;
  direction: Direction;
  resultType: ResultType;
  sourceLabel: string;
  asOfDate: IsoDate;
  baselineRef: string | null;
  methodNote: string;
  confidence: Confidence;
  validationStatus: ValidationStatus;
  evidenceOwnerRole: string;
  timeBasis: TimeBasis;
}

export interface PortfolioTrendPoint extends Synthetic {
  periodId: PeriodId;
  scopeId: string;
  asOfDate: IsoDate;
  value: number | null;
  target: number | null;
  unit: string;
  resultType: ResultType;
  sourceLabel: string;
  coverageNote: string;
}

export interface Intervention extends Synthetic {
  id: string;
  projectId: string;
  periodId: PeriodId;
  triggerCode: TriggerCode;
  /** Observation or milestone IDs; at least one. */
  evidenceIds: string[];
  reason: string;
  proposedAction: string;
  actionOwnerRole: string;
  decisionAuthorityRole: string;
  dueDate: IsoDate;
  status: InterventionStatus;
  followUpEvidenceNeeded: string;
  /** Must match INTERVENTION_STATUS_LABELS[status]. */
  statusLabel: InterventionStatusLabel;
}

/** The seven seed files together (§5 `data/`). Indexing and cross-reference checks are T05. */
export interface Seed {
  periods: Period[];
  projects: Project[];
  milestones: Milestone[];
  snapshots: ProjectSnapshot[];
  observations: MetricObservation[];
  trend: PortfolioTrendPoint[];
  interventions: Intervention[];
}

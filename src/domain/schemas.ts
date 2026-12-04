// Zod schemas mirroring types.ts (Architecture §4, §6). tests/unit/schemas.types.spec.ts
// fails the type-check if a schema and its type drift apart.
//
// Rules applied to every record:
// - `.strict()`: unknown keys are rejected, so a typo in a seed file fails loudly.
// - Nullable fields must be present: `null` is accepted, a missing key (undefined) is not.
// - Numbers must be finite; IDs, period IDs and dates must match their formats.
import { z } from 'zod';
import {
  CONFIDENCE_LEVELS,
  DIRECTIONS,
  EMISSIONS_TREATMENTS,
  INTERVENTION_STATUS_LABELS,
  INTERVENTION_STATUSES,
  ISO_DATE_PATTERN,
  METRIC_TYPES,
  OUTCOME_STATUSES,
  PERIOD_ID_PATTERN,
  RECORD_ID_PATTERN,
  RESULT_TYPES,
  SCHEDULE_STATUSES,
  TIME_BASES,
  TRIGGER_CODES,
  VALIDATION_STATUSES,
  type PeriodId,
} from './types';

// ---------- Scalars ----------

/** True when `YYYY-MM-DD` names a real calendar day (rejects 2026-02-30). */
export function isCalendarDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

const text = z.string().min(1, 'Must not be empty');
const recordId = z
  .string()
  .regex(RECORD_ID_PATTERN, 'IDs use letters, digits and hyphens only (Architecture §7)');
const isoDate = z.string().refine(isCalendarDate, 'Expected a real calendar date as YYYY-MM-DD');
const periodId = z.custom<PeriodId>(
  (value) => typeof value === 'string' && PERIOD_ID_PATTERN.test(value),
  'Expected a period ID like 2026-Q4',
);
const finite = z.number().finite();
const provenance = z.literal('synthetic');

// ---------- Records (§6.2) ----------

export const PeriodSchema = z
  .object({
    id: periodId,
    label: text,
    asOfDate: isoDate,
    hasProjectDetail: z.boolean(),
    provenance,
  })
  .strict();

export const ProjectSchema = z
  .object({
    id: recordId,
    name: text,
    lever: text,
    region: text,
    ownerRole: text,
    description: text,
    emissionsTreatment: z.enum(EMISSIONS_TREATMENTS),
    provenance,
  })
  .strict();

export const MilestoneSchema = z
  .object({
    id: recordId,
    projectId: recordId,
    name: text,
    plannedDate: isoDate,
    completedDate: isoDate.nullable(),
    critical: z.boolean(),
    provenance,
  })
  .strict();

export const ProjectSnapshotSchema = z
  .object({
    projectId: recordId,
    periodId,
    scheduleStatus: z.enum(SCHEDULE_STATUSES),
    physicalOutputSummary: text,
    primaryOutcomeMetricId: recordId,
    outcomeStatus: z.enum(OUTCOME_STATUSES),
    riskSummary: text,
    dependencyProjectIds: z.array(recordId),
    provenance,
  })
  .strict();

export const MetricObservationSchema = z
  .object({
    id: recordId,
    projectId: recordId,
    periodId,
    metricName: text,
    metricType: z.enum(METRIC_TYPES),
    unit: text,
    value: finite.nullable(),
    target: finite.nullable(),
    direction: z.enum(DIRECTIONS),
    resultType: z.enum(RESULT_TYPES),
    sourceLabel: text,
    asOfDate: isoDate,
    baselineRef: text.nullable(),
    methodNote: text,
    confidence: z.enum(CONFIDENCE_LEVELS),
    validationStatus: z.enum(VALIDATION_STATUSES),
    evidenceOwnerRole: text,
    timeBasis: z.enum(TIME_BASES),
    provenance,
  })
  .strict();

export const PortfolioTrendPointSchema = z
  .object({
    periodId,
    scopeId: recordId,
    asOfDate: isoDate,
    value: finite.nullable(),
    target: finite.nullable(),
    unit: text,
    resultType: z.enum(RESULT_TYPES),
    sourceLabel: text,
    coverageNote: text,
    provenance,
  })
  .strict();

export const InterventionSchema = z
  .object({
    id: recordId,
    projectId: recordId,
    periodId,
    triggerCode: z.enum(TRIGGER_CODES),
    evidenceIds: z.array(recordId).min(1, 'An intervention must cite at least one evidence record'),
    reason: text,
    proposedAction: text,
    actionOwnerRole: text,
    decisionAuthorityRole: text,
    dueDate: isoDate,
    status: z.enum(INTERVENTION_STATUSES),
    followUpEvidenceNeeded: text,
    statusLabel: z.enum([
      INTERVENTION_STATUS_LABELS.open,
      INTERVENTION_STATUS_LABELS.in_review,
      INTERVENTION_STATUS_LABELS.closed,
    ]),
    provenance,
  })
  .strict()
  .superRefine((intervention, ctx) => {
    const expected = INTERVENTION_STATUS_LABELS[intervention.status];
    if (intervention.statusLabel !== expected) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['statusLabel'],
        message: `statusLabel must be "${expected}" when status is "${intervention.status}"`,
      });
    }
  });

/** All seven seed files together. Cross-reference checks are added in T05 (loadSeed.ts). */
export const SeedSchema = z
  .object({
    periods: z.array(PeriodSchema),
    projects: z.array(ProjectSchema),
    milestones: z.array(MilestoneSchema),
    snapshots: z.array(ProjectSnapshotSchema),
    observations: z.array(MetricObservationSchema),
    trend: z.array(PortfolioTrendPointSchema),
    interventions: z.array(InterventionSchema),
  })
  .strict();

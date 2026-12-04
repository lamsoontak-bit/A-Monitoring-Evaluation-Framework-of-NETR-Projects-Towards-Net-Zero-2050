// Display formatting (Architecture §8, §11). The only place numbers are rounded and the
// only source of user-facing wording for statuses and missing values.
import type {
  Confidence,
  InterventionStatus,
  OutcomeStatus,
  ResultType,
  ScheduleStatus,
  TriggerCode,
  ValidationStatus,
} from './types';

// ---------- Missing and non-applicable states (§11) ----------

export const STATE_TEXT = {
  notAvailable: 'Not available',
  notAvailableForPeriod: 'Not available for this period',
  notApplicableEnabling: 'Not applicable (enabling project)',
  unknown: 'Unknown',
  missingEvidence: 'Missing evidence',
} as const;

// ---------- Status labels ----------

export const SCHEDULE_LABELS = {
  on_schedule: 'On schedule',
  at_risk: 'At risk',
  delayed: 'Delayed',
  unknown: 'Unknown',
} as const satisfies Record<ScheduleStatus, string>;

export const OUTCOME_LABELS = {
  meets_target: 'Meets target',
  below_target: 'Below target',
  at_risk: 'At risk',
  unknown: 'Unknown',
  not_applicable: 'Not applicable',
} as const satisfies Record<OutcomeStatus, string>;

export const RESULT_TYPE_LABELS = {
  reported: 'Reported',
  estimated: 'Estimated',
  forecast: 'Forecast',
} as const satisfies Record<ResultType, string>;

export const VALIDATION_LABELS = {
  unvalidated: 'Unvalidated',
  validated: 'Validated',
  stale: 'Stale',
} as const satisfies Record<ValidationStatus, string>;

export const CONFIDENCE_LABELS = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
} as const satisfies Record<Confidence, string>;

export const INTERVENTION_STATUS_COUNT_LABELS = {
  open: 'Open',
  in_review: 'In review',
  closed: 'Closed',
} as const satisfies Record<InterventionStatus, string>;

/** Plain-words trigger descriptions; the code is shown after them in brackets (§6.1). */
export const TRIGGER_DESCRIPTIONS = {
  OUTCOME_BELOW_90: 'Higher-is-better outcome below 90% of a positive, comparable period target',
  CRITICAL_MILESTONE_OVERDUE_90:
    'An incomplete critical milestone is more than 90 days overdue at the reporting snapshot',
} as const satisfies Record<TriggerCode, string>;

export function formatTrigger(code: TriggerCode): string {
  return `${TRIGGER_DESCRIPTIONS[code]} (${code})`;
}

// ---------- Numbers ----------

/** Display decimals per unit; anything not listed is shown as a whole number. */
const UNIT_DECIMALS: Readonly<Record<string, number>> = {
  'MtCO2e/yr': 2,
};

export function decimalsFor(unit: string): number {
  return UNIT_DECIMALS[unit] ?? 0;
}

/** Units as displayed, e.g. `MtCO2e/yr` → `MtCO₂e/yr`. */
export function formatUnit(unit: string): string {
  return unit.replace('CO2', 'CO₂');
}

/** Rounds half away from zero to `decimals`, avoiding binary artefacts like 0.18000000000000005. */
export function formatNumber(value: number, decimals = 0): string {
  const factor = 10 ** decimals;
  const rounded = Math.sign(value) * Math.round(Math.abs(value) * factor + Number.EPSILON) / factor;
  const safe = Object.is(rounded, -0) ? 0 : rounded;
  return safe.toLocaleString('en-GB', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/** A value with its unit, e.g. `0.82 MtCO₂e/yr`; `null` → "Not available". */
export function formatQuantity(value: number | null, unit: string, decimals = decimalsFor(unit)): string {
  if (value === null) return STATE_TEXT.notAvailable;
  return `${formatNumber(value, decimals)} ${formatUnit(unit)}`;
}

/** "64 of 100 GWh"; a missing value or target is never shown as zero. */
export function formatValueOfTarget(
  value: number | null,
  target: number | null,
  unit: string,
  decimals = decimalsFor(unit),
): string {
  if (value === null) return STATE_TEXT.notAvailable;
  if (target === null) return `${formatQuantity(value, unit, decimals)} (target not available)`;
  return `${formatNumber(value, decimals)} of ${formatNumber(target, decimals)} ${formatUnit(unit)}`;
}

/** R3 output as a whole percentage, e.g. `64%`; `null` → "Not available". */
export function formatPercent(attainmentPct: number | null): string {
  if (attainmentPct === null) return STATE_TEXT.notAvailable;
  return `${formatNumber(attainmentPct, 0)}%`;
}

/**
 * R4 output in words: `0.18 below`, `0.05 above`, `on target`; `null` → "Not available".
 * Rounds first, so a shortfall that rounds to zero reads as "on target".
 */
export function formatShortfall(value: number | null, decimals = 0, unit?: string): string {
  if (value === null) return STATE_TEXT.notAvailable;
  const amount = formatNumber(Math.abs(value), decimals);
  if (Number(amount.replace(/,/g, '')) === 0) return 'on target';
  const withUnit = unit ? `${amount} ${formatUnit(unit)}` : amount;
  return `${withUnit} ${value > 0 ? 'below' : 'above'}`;
}

/** R1/R2 counts, e.g. `3 of 4`. */
export function formatCount(count: number, total: number): string {
  return `${count} of ${total}`;
}

// ---------- Dates ----------

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** `2026-12-31` → `31 Dec 2026`, read as a calendar date (no time zone shift, §8). */
export function formatDate(isoDate: string): string {
  const year = isoDate.slice(0, 4);
  const month = MONTHS[Number(isoDate.slice(5, 7)) - 1];
  const day = Number(isoDate.slice(8, 10));
  if (!month || !Number.isInteger(day)) return isoDate;
  return `${day} ${month} ${year}`;
}

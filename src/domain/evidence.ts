// Rule R7 Evidence state (Architecture §8, §11). Pure. Describes how trustworthy the evidence
// behind a figure is; it never judges performance (the value plays no part).
import { formatDate } from './format';
import { daysBetween } from './triggers';
import type { IsoDate, MetricObservation } from './types';

export type EvidenceState = 'missing' | 'stale' | 'unvalidated' | 'ok';

/** Evidence older than one reporting quarter before the snapshot is stale. */
export const STALE_AFTER_DAYS = 92;

/**
 * R7: `missing` (no evidence record), `stale` (marked stale, or dated more than
 * STALE_AFTER_DAYS before the snapshot), `unvalidated`, or `ok` (validated and current).
 * A missing *value* with a present record (e.g. a forecast) is not missing evidence.
 */
export function evidenceState(obs: MetricObservation | null | undefined, asOfDate: IsoDate): EvidenceState {
  if (!obs) return 'missing';
  if (obs.validationStatus === 'stale' || daysBetween(obs.asOfDate, asOfDate) > STALE_AFTER_DAYS) {
    return 'stale';
  }
  if (obs.validationStatus === 'unvalidated') return 'unvalidated';
  return 'ok';
}

/**
 * The validation note shown with missing or stale evidence, or `null` when none is needed.
 * Notes describe the evidence only; they never state a performance status (§8, §11).
 */
export function evidenceNote(state: EvidenceState, obs?: MetricObservation | null): string | null {
  switch (state) {
    case 'missing':
      return 'Validation note: no evidence is recorded for this figure, so no judgement is made.';
    case 'stale':
      return obs
        ? `Validation note: evidence dated ${formatDate(obs.asOfDate)} is out of date, so no judgement is made.`
        : 'Validation note: evidence is out of date, so no judgement is made.';
    case 'unvalidated':
    case 'ok':
      return null;
  }
}

/** Short label for the evidence column, e.g. "Unvalidated (synthetic)" as in the design. */
export function evidenceLabel(state: EvidenceState, obs?: MetricObservation | null): string {
  const synthetic = obs?.provenance === 'synthetic' ? ' (synthetic)' : '';
  switch (state) {
    case 'missing':
      return 'Missing evidence';
    case 'stale':
      return `Stale${synthetic}`;
    case 'unvalidated':
      return `Unvalidated${synthetic}`;
    case 'ok':
      return `Validated${synthetic}`;
  }
}

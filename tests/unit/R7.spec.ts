// R7 Evidence state (Architecture §8, §11). Q4 expected: all evidence synthetic, unvalidated.
import { describe, expect, it } from 'vitest';
import { getBundledSeed } from '../../src/domain/bundledSeed';
import { evidenceLabel, evidenceNote, evidenceState, type EvidenceState } from '../../src/domain/evidence';
import { OUTCOME_LABELS, SCHEDULE_LABELS } from '../../src/domain/format';
import type { MetricObservation } from '../../src/domain/types';

const seed = getBundledSeed();
const ASOF = '2026-12-31';
const sol = seed.observationsById.get('SOL-Q4-EXP')!;
const obs = (change: Partial<MetricObservation>): MetricObservation => ({ ...sol, ...change });

describe('R7 evidenceState', () => {
  it('Q4 seed: every observation is unvalidated (including GRID, whose value is missing)', () => {
    const states = new Set(seed.observations.map((o) => evidenceState(o, ASOF)));
    expect(states).toEqual(new Set(['unvalidated']));
    expect(evidenceState(seed.observationsById.get('GRID-Q4-CAP'), ASOF)).toBe('unvalidated');
  });

  it('Q4 seed: label reads "Unvalidated (synthetic)" as in the design', () => {
    expect(evidenceLabel(evidenceState(sol, ASOF), sol)).toBe('Unvalidated (synthetic)');
  });

  it('no evidence record is missing', () => {
    expect(evidenceState(undefined, ASOF)).toBe('missing');
    expect(evidenceState(null, ASOF)).toBe('missing');
  });

  it('marked stale, or dated more than 92 days before the snapshot, is stale', () => {
    expect(evidenceState(obs({ validationStatus: 'stale' }), ASOF)).toBe('stale');
    expect(evidenceState(obs({ asOfDate: '2026-09-29' }), ASOF)).toBe('stale'); // 93 days
    expect(evidenceState(obs({ asOfDate: '2026-09-30' }), ASOF)).toBe('unvalidated'); // 92 days
  });

  it('validated and current is ok', () => {
    expect(evidenceState(obs({ validationStatus: 'validated' }), ASOF)).toBe('ok');
  });

  it('missing beats stale beats unvalidated', () => {
    expect(evidenceState(obs({ validationStatus: 'stale', asOfDate: '2025-01-01' }), ASOF)).toBe('stale');
    expect(evidenceState(obs({ validationStatus: 'unvalidated', asOfDate: '2025-01-01' }), ASOF)).toBe('stale');
  });

  it('never depends on the value (no performance judgement)', () => {
    for (const value of [0, 64, 100, 1000, null]) {
      expect(evidenceState(obs({ value }), ASOF)).toBe('unvalidated');
    }
  });
});

describe('validation notes', () => {
  const performanceWords = [...Object.values(OUTCOME_LABELS), ...Object.values(SCHEDULE_LABELS)].filter(
    (w) => w !== 'Unknown',
  );

  it.each(['missing', 'stale'] as EvidenceState[])('%s evidence gives a validation note', (state) => {
    const note = evidenceNote(state, state === 'stale' ? obs({ validationStatus: 'stale' }) : null);
    expect(note).toMatch(/^Validation note: /);
    expect(note).toContain('no judgement is made');
  });

  it('stale note names the evidence date', () => {
    expect(evidenceNote('stale', obs({ asOfDate: '2026-06-30' }))).toContain('30 Jun 2026');
  });

  it('notes never state a performance status', () => {
    for (const state of ['missing', 'stale'] as EvidenceState[]) {
      const note = evidenceNote(state, sol) ?? '';
      for (const word of performanceWords) expect(note).not.toContain(word);
    }
  });

  it('unvalidated and ok need no note', () => {
    expect(evidenceNote('unvalidated', sol)).toBeNull();
    expect(evidenceNote('ok', sol)).toBeNull();
  });

  it('labels for each state are distinct', () => {
    const labels = (['missing', 'stale', 'unvalidated', 'ok'] as EvidenceState[]).map((s) => evidenceLabel(s, sol));
    expect(new Set(labels).size).toBe(4);
    expect(evidenceLabel('missing')).toBe('Missing evidence');
  });
});

// R6a Outcome trigger (Architecture §8). Q4 expected: SOL fires (64%).
import { describe, expect, it } from 'vitest';
import { getBundledSeed } from '../../src/domain/bundledSeed';
import { outcomeBelowThreshold } from '../../src/domain/triggers';
import type { MetricObservation } from '../../src/domain/types';

const seed = getBundledSeed();
const sol = seed.observationsById.get('SOL-Q4-EXP')!;
const obs = (change: Partial<MetricObservation>): MetricObservation => ({ ...sol, ...change });

describe('R6a outcomeBelowThreshold', () => {
  it('Q4 seed: SOL exports fire at 64%', () => {
    expect(outcomeBelowThreshold(sol)).toBe(true);
  });

  it('Q4 seed: only SOL fires among primary outcomes (EFF and BIO at 100%, GRID value missing)', () => {
    const fired = seed.snapshots
      .map((s) => seed.observationsById.get(s.primaryOutcomeMetricId)!)
      .filter((o) => outcomeBelowThreshold(o))
      .map((o) => o.projectId);
    expect(fired).toEqual(['SOL']);
  });

  it('89.9% fires; exactly 90% does not (strictly below)', () => {
    expect(outcomeBelowThreshold(obs({ value: 89.9, target: 100 }))).toBe(true);
    expect(outcomeBelowThreshold(obs({ value: 90, target: 100 }))).toBe(false);
    expect(outcomeBelowThreshold(obs({ value: 9, target: 10 }))).toBe(false);
    expect(outcomeBelowThreshold(obs({ value: 0.9, target: 1 }))).toBe(false);
  });

  it('at or above target does not fire', () => {
    expect(outcomeBelowThreshold(obs({ value: 100, target: 100 }))).toBe(false);
    expect(outcomeBelowThreshold(obs({ value: 120, target: 100 }))).toBe(false);
  });

  it.each([
    ['zero target', { value: 5, target: 0 }],
    ['negative target', { value: 5, target: -1 }],
    ['null target', { value: 5, target: null }],
    ['null value (missing, not zero)', { value: null, target: 100 }],
    ['lower-is-better', { value: 10, target: 100, direction: 'lower_is_better' as const }],
    ['emissions metric', { value: 0.1, target: 0.5, metricType: 'emissions' as const }],
    ['output metric', { value: 1, target: 3, metricType: 'output' as const }],
  ])('%s does not fire', (_name, change) => {
    expect(outcomeBelowThreshold(obs(change))).toBe(false);
  });

  it('a real zero against a positive target fires', () => {
    expect(outcomeBelowThreshold(obs({ value: 0, target: 100 }))).toBe(true);
  });

  it('threshold is a parameter', () => {
    expect(outcomeBelowThreshold(obs({ value: 70, target: 100 }), 0.75)).toBe(true);
    expect(outcomeBelowThreshold(obs({ value: 80, target: 100 }), 0.75)).toBe(false);
  });
});

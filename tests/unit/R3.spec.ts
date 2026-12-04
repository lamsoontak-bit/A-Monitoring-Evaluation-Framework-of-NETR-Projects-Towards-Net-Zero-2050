// R3 Target attainment (Architecture §8). Q4 expected: SOL exports 64%, portfolio 82%.
import { describe, expect, it } from 'vitest';
import { getBundledSeed } from '../../src/domain/bundledSeed';
import { attainment } from '../../src/domain/calculations';

describe('R3 attainment', () => {
  it('Q4 seed: SOL exports 64%', () => {
    const o = getBundledSeed().observationsById.get('SOL-Q4-EXP');
    expect(o && attainment(o.value, o.target, o.direction)).toBe(64);
  });

  it('Q4 seed: portfolio 82%', () => {
    const t = getBundledSeed().trendByPeriod.get('2026-Q4');
    expect(t && attainment(t.value, t.target, 'higher_is_better')).toBeCloseTo(82, 10);
  });

  it('Q1–Q3 seed: 80%, 80%, 86.67% (shown as 87%)', () => {
    const trend = getBundledSeed().trendByPeriod;
    const pct = (id: '2026-Q1' | '2026-Q2' | '2026-Q3') => {
      const t = trend.get(id);
      return t ? attainment(t.value, t.target, 'higher_is_better') : undefined;
    };
    expect(pct('2026-Q1')).toBeCloseTo(80, 10);
    expect(pct('2026-Q2')).toBeCloseTo(80, 10);
    expect(pct('2026-Q3')).toBeCloseTo(86.6667, 3);
  });

  it('keeps full precision (no rounding)', () => {
    expect(attainment(2, 3, 'higher_is_better')).toBe((2 / 3) * 100);
  });

  it('exceeding the target gives more than 100%', () => {
    expect(attainment(120, 100, 'higher_is_better')).toBe(120);
  });

  it.each([
    ['zero target', 5, 0],
    ['negative target', 5, -10],
    ['null target', 5, null],
    ['null value', null, 100],
    ['both null', null, null],
    ['NaN value', Number.NaN, 100],
    ['infinite target', 5, Infinity],
  ] as const)('%s → null (Not available)', (_name, value, target) => {
    expect(attainment(value, target, 'higher_is_better')).toBeNull();
  });

  it('lower-is-better measures are not comparable → null', () => {
    expect(attainment(80, 100, 'lower_is_better')).toBeNull();
  });

  it('zero value with a positive target is a real 0%', () => {
    expect(attainment(0, 100, 'higher_is_better')).toBe(0);
  });
});

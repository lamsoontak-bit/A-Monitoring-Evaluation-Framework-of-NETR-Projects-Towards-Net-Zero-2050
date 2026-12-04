// R4 Shortfall (Architecture §8). Q4 expected: 0.18 MtCO2e/yr below.
import { describe, expect, it } from 'vitest';
import { getBundledSeed } from '../../src/domain/bundledSeed';
import { shortfall } from '../../src/domain/calculations';
import { formatShortfall } from '../../src/domain/format';

describe('R4 shortfall', () => {
  it('Q4 seed: portfolio shortfall is 0.18 at full precision and shows as "0.18 below"', () => {
    const t = getBundledSeed().trendByPeriod.get('2026-Q4');
    const value = t ? shortfall(t.value, t.target) : null;
    expect(value).toBeCloseTo(0.18, 12);
    expect(value).toBe(1.0 - 0.82); // full precision: 0.18000000000000005, not rounded here
    expect(formatShortfall(value, 2)).toBe('0.18 below');
  });

  it('Q4 seed: SOL exports 36 GWh short', () => {
    const o = getBundledSeed().observationsById.get('SOL-Q4-EXP');
    expect(o ? shortfall(o.value, o.target) : null).toBe(36);
  });

  it('positive is a shortfall, negative an exceedance, zero on target', () => {
    expect(shortfall(80, 100)).toBe(20);
    expect(shortfall(120, 100)).toBe(-20);
    expect(shortfall(100, 100)).toBe(0);
  });

  it.each([
    ['null value', null, 100],
    ['null target', 80, null],
    ['both null', null, null],
    ['NaN', Number.NaN, 100],
  ] as const)('%s → null', (_name, value, target) => {
    expect(shortfall(value, target)).toBeNull();
  });

  it('a zero target is still a valid shortfall (R3, not R4, refuses it)', () => {
    expect(shortfall(5, 0)).toBe(-5);
  });
});

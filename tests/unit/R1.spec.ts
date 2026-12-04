// R1 On schedule (Architecture §8). Q4 expected: 3 of 4.
import { describe, expect, it } from 'vitest';
import { getBundledSeed } from '../../src/domain/bundledSeed';
import { countOnSchedule } from '../../src/domain/calculations';
import { snap } from './helpers/snapshot';

const ALL = ['SOL', 'EFF', 'GRID', 'BIO'];

describe('R1 countOnSchedule', () => {
  it('Q4 seed: 3 of 4 on schedule, none missing', () => {
    const seed = getBundledSeed();
    const scope = seed.projects.map((p) => p.id);
    expect(countOnSchedule(seed.snapshotsByPeriod.get('2026-Q4') ?? [], scope)).toEqual({
      count: 3,
      total: 4,
      missing: 0,
    });
  });

  it('Q1–Q3 seed: no snapshots, so all 4 are missing (never inferred)', () => {
    const seed = getBundledSeed();
    for (const id of ['2026-Q1', '2026-Q2', '2026-Q3'] as const) {
      expect(countOnSchedule(seed.snapshotsByPeriod.get(id) ?? [], ALL)).toEqual({ count: 0, total: 4, missing: 4 });
    }
  });

  it('unknown, at_risk and delayed are not on schedule', () => {
    const snapshots = [
      snap({ projectId: 'SOL', scheduleStatus: 'unknown' }),
      snap({ projectId: 'EFF', scheduleStatus: 'at_risk' }),
      snap({ projectId: 'GRID', scheduleStatus: 'delayed' }),
      snap({ projectId: 'BIO', scheduleStatus: 'on_schedule' }),
    ];
    expect(countOnSchedule(snapshots, ALL)).toEqual({ count: 1, total: 4, missing: 0 });
  });

  it('reports partial coverage when snapshots are missing', () => {
    expect(countOnSchedule([snap({ projectId: 'SOL' })], ALL)).toEqual({ count: 1, total: 4, missing: 3 });
  });

  it('ignores snapshots for projects outside the scope', () => {
    const snapshots = [snap({ projectId: 'SOL' }), snap({ projectId: 'OTHER' })];
    expect(countOnSchedule(snapshots, ['SOL', 'EFF'])).toEqual({ count: 1, total: 2, missing: 1 });
  });

  it('empty scope gives 0 of 0', () => {
    expect(countOnSchedule([snap({ projectId: 'SOL' })], [])).toEqual({ count: 0, total: 0, missing: 0 });
  });
});

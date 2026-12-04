// R2 Outcome gaps/risks (Architecture §8). Q4 expected: 2 of 4 (SOL below, GRID at risk).
import { describe, expect, it } from 'vitest';
import { getBundledSeed } from '../../src/domain/bundledSeed';
import { countOutcomeIssues } from '../../src/domain/calculations';
import { SCHEDULE_STATUSES } from '../../src/domain/types';
import { snap } from './helpers/snapshot';

describe('R2 countOutcomeIssues', () => {
  it('Q4 seed: SOL below target, GRID at risk, 2 distinct', () => {
    const seed = getBundledSeed();
    expect(countOutcomeIssues(seed.snapshotsByPeriod.get('2026-Q4') ?? [])).toEqual({
      belowTarget: ['SOL'],
      atRisk: ['GRID'],
      count: 2,
    });
  });

  it('no snapshots gives no issues', () => {
    expect(countOutcomeIssues([])).toEqual({ belowTarget: [], atRisk: [], count: 0 });
  });

  it('meets_target, unknown and not_applicable are not issues', () => {
    const snapshots = [
      snap({ projectId: 'A', outcomeStatus: 'meets_target' }),
      snap({ projectId: 'B', outcomeStatus: 'unknown' }),
      snap({ projectId: 'C', outcomeStatus: 'not_applicable' }),
    ];
    expect(countOutcomeIssues(snapshots).count).toBe(0);
  });

  it('counts each project once', () => {
    const snapshots = [
      snap({ projectId: 'A', outcomeStatus: 'below_target' }),
      snap({ projectId: 'A', outcomeStatus: 'below_target' }),
    ];
    expect(countOutcomeIssues(snapshots)).toEqual({ belowTarget: ['A'], atRisk: [], count: 1 });
  });

  it('never reads schedule status (P1)', () => {
    const base = [
      snap({ projectId: 'A', outcomeStatus: 'below_target' }),
      snap({ projectId: 'B', outcomeStatus: 'meets_target' }),
    ];
    const expected = countOutcomeIssues(base);
    for (const scheduleStatus of SCHEDULE_STATUSES) {
      const changed = base.map((s) => ({ ...s, scheduleStatus }));
      expect(countOutcomeIssues(changed)).toEqual(expected);
    }
  });
});

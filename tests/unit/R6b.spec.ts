// R6b Overdue trigger (Architecture §8). Q4 expected: GRID fires (95 days).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getBundledSeed } from '../../src/domain/bundledSeed';
import { criticalMilestoneOverdue, daysBetween, daysOverdue } from '../../src/domain/triggers';
import type { Milestone } from '../../src/domain/types';

const seed = getBundledSeed();
const ASOF = '2026-12-31';
const gridM3 = seed.milestonesById.get('GRID-M3')!;
const ms = (change: Partial<Milestone>): Milestone => ({ ...gridM3, ...change });

afterEach(() => {
  vi.useRealTimers();
});

describe('daysBetween: whole UTC calendar days', () => {
  it('counts calendar days', () => {
    expect(daysBetween('2026-09-27', '2026-12-31')).toBe(95);
    expect(daysBetween('2026-03-01', '2026-04-01')).toBe(31);
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2);
    expect(daysBetween('2026-12-31', '2026-12-31')).toBe(0);
    expect(daysBetween('2026-12-31', '2026-12-30')).toBe(-1);
  });

  it('is unaffected by daylight-saving changes', () => {
    // Sydney and London both change clocks around these dates.
    expect(daysBetween('2026-04-04', '2026-04-06')).toBe(2);
    expect(daysBetween('2026-10-03', '2026-10-05')).toBe(2);
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
  });
});

describe('R6b criticalMilestoneOverdue', () => {
  it('Q4 seed: GRID feeder connection is 95 days overdue and fires', () => {
    expect(daysOverdue(gridM3, ASOF)).toBe(95);
    expect(criticalMilestoneOverdue(gridM3, ASOF)).toBe(true);
  });

  it('Q4 seed: no other milestone fires', () => {
    const fired = seed.milestones.filter((m) => criticalMilestoneOverdue(m, ASOF)).map((m) => m.id);
    expect(fired).toEqual(['GRID-M3']);
  });

  it('91 days fires; exactly 90 does not', () => {
    expect(criticalMilestoneOverdue(ms({ plannedDate: '2026-10-01' }), ASOF)).toBe(true); // 91
    expect(criticalMilestoneOverdue(ms({ plannedDate: '2026-10-02' }), ASOF)).toBe(false); // 90
  });

  it('is measured to the period snapshot date, not today', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2030-06-01T00:00:00Z'));
    expect(daysOverdue(gridM3, ASOF)).toBe(95);
    expect(criticalMilestoneOverdue(gridM3, '2026-09-30')).toBe(false); // Q3 snapshot: 3 days
  });

  it('non-critical milestones never fire', () => {
    expect(criticalMilestoneOverdue(ms({ critical: false }), ASOF)).toBe(false);
  });

  it('completed on or before the snapshot does not fire', () => {
    expect(daysOverdue(ms({ completedDate: '2026-12-31' }), ASOF)).toBeNull();
    expect(criticalMilestoneOverdue(ms({ completedDate: '2026-11-01' }), ASOF)).toBe(false);
  });

  it('completed after the snapshot was still incomplete at the snapshot, so it fires', () => {
    expect(criticalMilestoneOverdue(ms({ completedDate: '2027-01-10' }), ASOF)).toBe(true);
  });

  it('not yet due gives zero or negative days and does not fire', () => {
    expect(daysOverdue(ms({ plannedDate: '2027-02-01' }), ASOF)).toBe(-32);
    expect(criticalMilestoneOverdue(ms({ plannedDate: '2027-02-01' }), ASOF)).toBe(false);
  });
});

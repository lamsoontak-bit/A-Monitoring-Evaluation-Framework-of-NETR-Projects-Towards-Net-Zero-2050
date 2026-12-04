// R6c Grouping and check (Architecture §8). Q4 expected: 2 groups matching INT-SOL and
// INT-GRID; both confirmed. Nothing creates, edits or removes an intervention (P5).
import { describe, expect, it } from 'vitest';
import { getBundledSeed } from '../../src/domain/bundledSeed';
import {
  checkIntervention,
  evaluateTriggers,
  groupAlerts,
  RULE_CHECK_CONFIRMED,
  type Alert,
} from '../../src/domain/triggers';
import type { Intervention } from '../../src/domain/types';

const seed = getBundledSeed();
const q4 = seed.periodsById.get('2026-Q4')!;
const q4Alerts = () =>
  evaluateTriggers(q4, seed.observationsByPeriod.get('2026-Q4') ?? [], seed.milestones);

describe('evaluateTriggers', () => {
  it('Q4 seed: SOL outcome (64%) and GRID milestone (95 days)', () => {
    expect(q4Alerts()).toEqual([
      { triggerCode: 'OUTCOME_BELOW_90', projectId: 'SOL', periodId: '2026-Q4', evidenceId: 'SOL-Q4-EXP', attainment: 64 },
      {
        triggerCode: 'CRITICAL_MILESTONE_OVERDUE_90',
        projectId: 'GRID',
        periodId: '2026-Q4',
        evidenceId: 'GRID-M3',
        daysOverdue: 95,
      },
    ]);
  });

  it('periods without project detail raise nothing (no reuse of Q4 detail)', () => {
    for (const id of ['2026-Q1', '2026-Q2', '2026-Q3'] as const) {
      const period = seed.periodsById.get(id)!;
      expect(evaluateTriggers(period, seed.observations, seed.milestones)).toEqual([]);
    }
  });
});

describe('R6c groupAlerts', () => {
  it('Q4 seed: 2 groups, one per project and trigger', () => {
    const groups = groupAlerts(q4Alerts());
    expect(groups.map((g) => [g.projectId, g.triggerCode, g.evidenceIds])).toEqual([
      ['SOL', 'OUTCOME_BELOW_90', ['SOL-Q4-EXP']],
      ['GRID', 'CRITICAL_MILESTONE_OVERDUE_90', ['GRID-M3']],
    ]);
  });

  it('repeated alerts on the same project and issue merge into one group', () => {
    const [sol] = q4Alerts();
    const repeated: Alert[] = [sol!, sol!, { ...sol!, evidenceId: 'SOL-Q4-EXP-2' } as Alert];
    const groups = groupAlerts(repeated);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.evidenceIds).toEqual(['SOL-Q4-EXP', 'SOL-Q4-EXP-2']);
    expect(groups[0]?.alerts).toHaveLength(3);
  });

  it('different trigger codes on one project stay separate', () => {
    const [sol, grid] = q4Alerts();
    const groups = groupAlerts([sol!, { ...grid!, projectId: 'SOL' } as Alert]);
    expect(groups).toHaveLength(2);
  });
});

describe('R6c checkIntervention', () => {
  const groups = groupAlerts(q4Alerts());

  it('Q4 seed: both seeded interventions are confirmed', () => {
    for (const iv of seed.interventions) {
      expect(checkIntervention(iv, groups)).toMatchObject({ status: 'confirmed', message: RULE_CHECK_CONFIRMED });
    }
  });

  it('every alert group matches exactly one seeded intervention', () => {
    for (const g of groups) {
      const matches = seed.interventions.filter(
        (iv) => iv.projectId === g.projectId && iv.triggerCode === g.triggerCode && iv.periodId === g.periodId,
      );
      expect(matches).toHaveLength(1);
    }
  });

  it('a mismatched trigger code gives a validation note', () => {
    const iv = { ...seed.interventionsById.get('INT-SOL')!, triggerCode: 'CRITICAL_MILESTONE_OVERDUE_90' } as Intervention;
    expect(checkIntervention(iv, groups)).toEqual({
      status: 'not_confirmed',
      message: 'Validation note: no CRITICAL_MILESTONE_OVERDUE_90 alert for SOL in 2026-Q4',
    });
  });

  it('evidence that did not fire gives a validation note', () => {
    const iv = { ...seed.interventionsById.get('INT-GRID')!, evidenceIds: ['GRID-M3', 'GRID-M2'] };
    expect(checkIntervention(iv, groups)).toEqual({
      status: 'not_confirmed',
      message: 'Validation note: cited evidence GRID-M2 did not trigger CRITICAL_MILESTONE_OVERDUE_90',
    });
  });

  it('never changes the intervention or the seed (P5)', () => {
    const iv = seed.interventionsById.get('INT-SOL')!;
    const before = structuredClone(seed.interventions);
    Object.freeze(iv);
    expect(() => checkIntervention(iv, groups)).not.toThrow();
    expect(seed.interventions).toEqual(before);
    expect(seed.interventions).toHaveLength(2);
  });
});

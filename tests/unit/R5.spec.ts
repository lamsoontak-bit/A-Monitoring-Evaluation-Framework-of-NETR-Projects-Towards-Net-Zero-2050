// R5 Aggregation (Architecture §8). Q4 expected: 0.32 + 0.30 + 0.20 = 0.82, GRID excluded.
import { describe, expect, it } from 'vitest';
import { getBundledSeed } from '../../src/domain/bundledSeed';
import { aggregateEmissions } from '../../src/domain/calculations';
import { formatNumber } from '../../src/domain/format';
import type { MetricObservation } from '../../src/domain/types';

const seed = getBundledSeed();
const q4 = seed.observationsByPeriod.get('2026-Q4') ?? [];
const emissionsQ4 = q4.filter((o) => o.metricType === 'emissions');

function edit(id: string, change: Partial<MetricObservation>): MetricObservation[] {
  return q4.map((o) => (o.id === id ? { ...o, ...change } : o));
}

describe('R5 aggregateEmissions', () => {
  it('Q4 seed: 0.32 + 0.30 + 0.20 = 0.82 of 1.00, complete, GRID excluded', () => {
    const result = aggregateEmissions(q4, seed.projects);
    expect(result.state).toBe('complete');
    if (result.state !== 'complete') return;
    expect(result.contributions).toEqual([
      { projectId: 'SOL', value: 0.32, target: 0.5 },
      { projectId: 'EFF', value: 0.3, target: 0.3 },
      { projectId: 'BIO', value: 0.2, target: 0.2 },
    ]);
    expect(formatNumber(result.total, 2)).toBe('0.82');
    expect(result.target).toBeCloseTo(1.0, 12);
    expect(result.excluded).toEqual(['GRID']);
    expect(result.missing).toEqual([]);
    expect([result.unit, result.timeBasis, result.periodId]).toEqual(['MtCO2e/yr', 'annualised', '2026-Q4']);
  });

  it('Q4 seed: project total matches the Q4 portfolio trend point', () => {
    const result = aggregateEmissions(q4, seed.projects);
    const trend = seed.trendByPeriod.get('2026-Q4');
    expect(result.total).toBeCloseTo(trend?.value ?? Number.NaN, 12);
  });

  it('ignores outcome and output observations (GWh are never added to MtCO2e)', () => {
    expect(q4.some((o) => o.metricType !== 'emissions')).toBe(true);
    const all = aggregateEmissions(q4, seed.projects);
    const onlyEmissions = aggregateEmissions(emissionsQ4, seed.projects);
    expect(all).toEqual(onlyEmissions);
  });

  it('an enabling project with an emissions value is still excluded (no double count)', () => {
    const gridEmissions: MetricObservation = { ...emissionsQ4[0]!, id: 'GRID-Q4-CO2', projectId: 'GRID', value: 0.4 };
    const result = aggregateEmissions([...q4, gridEmissions], seed.projects);
    expect(result.total).toBeCloseTo(0.82, 12);
    expect(result.excluded).toEqual(['GRID']);
  });

  it('a missing contributor marks the result partial (and is never counted as zero)', () => {
    const noBio = q4.filter((o) => o.id !== 'BIO-Q4-CO2');
    const result = aggregateEmissions(noBio, seed.projects);
    expect(result.state).toBe('partial');
    expect(result.missing).toEqual(['BIO']);
    expect(result.total).toBeCloseTo(0.62, 12);
  });

  it('a null value also counts as missing', () => {
    const result = aggregateEmissions(edit('EFF-Q4-CO2', { value: null }), seed.projects);
    expect(result.state).toBe('partial');
    expect(result.missing).toEqual(['EFF']);
  });

  it('a missing target makes the summed target null, not smaller', () => {
    const result = aggregateEmissions(edit('SOL-Q4-CO2', { target: null }), seed.projects);
    expect(result.state === 'complete' && result.target).toBeNull();
  });

  it('mixed units are refused, not summed', () => {
    const result = aggregateEmissions(edit('EFF-Q4-CO2', { unit: 'ktCO2e/yr' }), seed.projects);
    expect(result).toMatchObject({ state: 'refused', total: null });
    expect(result.state === 'refused' && result.reason).toContain('Mixed units');
  });

  it('mixed time bases are refused', () => {
    const result = aggregateEmissions(edit('BIO-Q4-CO2', { timeBasis: 'quarter' }), seed.projects);
    expect(result.state === 'refused' && result.reason).toContain('Mixed time bases');
  });

  it('mixed periods (scope) are refused', () => {
    const result = aggregateEmissions(edit('BIO-Q4-CO2', { periodId: '2026-Q3' }), seed.projects);
    expect(result.state === 'refused' && result.reason).toContain('Mixed periods');
  });

  it('unattributed observations are refused', () => {
    const result = aggregateEmissions(edit('BIO-Q4-CO2', { projectId: 'NOPE' }), seed.projects);
    expect(result.state === 'refused' && result.reason).toContain('No matching project');
  });

  it('two values for one project are refused', () => {
    const extra: MetricObservation = { ...emissionsQ4[0]!, id: 'SOL-Q4-CO2-B' };
    const result = aggregateEmissions([...q4, extra], seed.projects);
    expect(result.state === 'refused' && result.reason).toContain('More than one');
  });

  it('Q1–Q3 seed: no project values, so the result is empty and every counted project is missing', () => {
    const result = aggregateEmissions(seed.observationsByPeriod.get('2026-Q2') ?? [], seed.projects);
    expect(result).toEqual({ state: 'empty', total: null, excluded: ['GRID'], missing: ['SOL', 'EFF', 'BIO'] });
  });
});

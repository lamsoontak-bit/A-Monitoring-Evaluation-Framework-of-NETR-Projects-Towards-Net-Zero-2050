// Display formatting (Architecture §8, §11) and the "round only in format.ts" rule.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  decimalsFor,
  formatCount,
  formatDate,
  formatNumber,
  formatPercent,
  formatQuantity,
  formatShortfall,
  formatTrigger,
  formatUnit,
  formatValueOfTarget,
  OUTCOME_LABELS,
  SCHEDULE_LABELS,
  STATE_TEXT,
} from '../../src/domain/format';

describe('only format.ts rounds (§8)', () => {
  it('calculations.ts contains no rounding or number formatting', () => {
    const source = readFileSync(join(process.cwd(), 'src/domain/calculations.ts'), 'utf8');
    expect(source).not.toMatch(/Math\.(round|floor|ceil|trunc)|toFixed|toPrecision|toLocaleString|Intl\./);
  });
});

describe('numbers', () => {
  it('rounds away binary artefacts', () => {
    expect(formatNumber(1.0 - 0.82, 2)).toBe('0.18');
    expect(formatNumber(0.1 + 0.2, 2)).toBe('0.30');
  });

  it('rounds half away from zero and keeps fixed decimals', () => {
    expect(formatNumber(86.6667, 0)).toBe('87');
    expect(formatNumber(2.5, 0)).toBe('3');
    expect(formatNumber(-2.5, 0)).toBe('-3');
    expect(formatNumber(0.5, 2)).toBe('0.50');
    expect(formatNumber(-0.001, 2)).toBe('0.00');
  });

  it('groups thousands', () => {
    expect(formatNumber(12345, 0)).toBe('12,345');
  });

  it('decimals per unit: emissions 2, energy and capacity whole numbers', () => {
    expect(decimalsFor('MtCO2e/yr')).toBe(2);
    expect(decimalsFor('GWh')).toBe(0);
    expect(decimalsFor('MW')).toBe(0);
  });

  it('displays CO₂ with a subscript', () => {
    expect(formatUnit('MtCO2e/yr')).toBe('MtCO₂e/yr');
    expect(formatUnit('GWh')).toBe('GWh');
  });
});

describe('Q4 figures as the design shows them', () => {
  it('KPI: 0.82 of 1.00 MtCO₂e/yr, 82%, 0.18 below', () => {
    expect(formatValueOfTarget(0.82, 1.0, 'MtCO2e/yr')).toBe('0.82 of 1.00 MtCO₂e/yr');
    expect(formatPercent(82.00000000000001)).toBe('82%');
    expect(formatShortfall(1.0 - 0.82, 2)).toBe('0.18 below');
  });

  it('SOL: 64 of 100 GWh, 64%, 36 GWh below', () => {
    expect(formatValueOfTarget(64, 100, 'GWh')).toBe('64 of 100 GWh');
    expect(formatPercent(64)).toBe('64%');
    expect(formatShortfall(36, 0, 'GWh')).toBe('36 GWh below');
  });

  it('counts: 3 of 4', () => {
    expect(formatCount(3, 4)).toBe('3 of 4');
  });
});

describe('missing values are never shown as zero (P2, §11)', () => {
  it('null → "Not available"', () => {
    expect(formatPercent(null)).toBe(STATE_TEXT.notAvailable);
    expect(formatShortfall(null)).toBe(STATE_TEXT.notAvailable);
    expect(formatQuantity(null, 'MW')).toBe(STATE_TEXT.notAvailable);
    expect(formatValueOfTarget(null, 100, 'MW')).toBe(STATE_TEXT.notAvailable);
  });

  it('missing target is said, not hidden', () => {
    expect(formatValueOfTarget(64, null, 'GWh')).toBe('64 GWh (target not available)');
  });

  it('a real zero is still shown as zero', () => {
    expect(formatPercent(0)).toBe('0%');
    expect(formatQuantity(0, 'GWh')).toBe('0 GWh');
  });

  it('the four state wordings are distinct', () => {
    const texts = [
      STATE_TEXT.notAvailable,
      STATE_TEXT.notApplicableEnabling,
      STATE_TEXT.unknown,
      STATE_TEXT.missingEvidence,
    ];
    expect(new Set(texts).size).toBe(4);
  });
});

describe('shortfall wording', () => {
  it('exceedance reads "above"; rounding to zero reads "on target"', () => {
    expect(formatShortfall(-0.05, 2)).toBe('0.05 above');
    expect(formatShortfall(0, 2)).toBe('on target');
    expect(formatShortfall(0.001, 2)).toBe('on target');
  });
});

describe('labels and dates', () => {
  it('status labels match the design', () => {
    expect(SCHEDULE_LABELS.on_schedule).toBe('On schedule');
    expect(SCHEDULE_LABELS.delayed).toBe('Delayed');
    expect(OUTCOME_LABELS.below_target).toBe('Below target');
    expect(OUTCOME_LABELS.at_risk).toBe('At risk');
  });

  it('trigger in plain words with the code in brackets (§6.1)', () => {
    expect(formatTrigger('CRITICAL_MILESTONE_OVERDUE_90')).toBe(
      'An incomplete critical milestone is more than 90 days overdue at the reporting snapshot (CRITICAL_MILESTONE_OVERDUE_90)',
    );
  });

  it('dates as calendar dates, no time zone shift', () => {
    expect(formatDate('2026-12-31')).toBe('31 Dec 2026');
    expect(formatDate('2027-01-15')).toBe('15 Jan 2027');
    expect(formatDate('2026-09-27')).toBe('27 Sep 2026');
  });
});

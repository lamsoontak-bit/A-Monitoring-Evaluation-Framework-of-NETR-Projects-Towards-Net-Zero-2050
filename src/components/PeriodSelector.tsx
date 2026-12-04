import { useId } from 'react';
import type { PeriodId } from '../domain/types';
import styles from './PeriodSelector.module.css';

interface Props {
  periods: readonly { id: PeriodId; label: string }[];
  value: PeriodId;
  onChange: (id: PeriodId) => void;
}

/**
 * Reporting period control (Architecture §10, §12): a segmented radio group on wide screens,
 * a native <select> below 600 px (only one is displayed at a time, via CSS). Changes are
 * announced to screen readers through an aria-live region.
 */
export function PeriodSelector({ periods, value, onChange }: Props) {
  const id = useId();
  const current = periods.find((p) => p.id === value);
  return (
    <div className={styles.wrap}>
      <fieldset className={styles.segmented}>
        <legend className={styles.legend}>Reporting period</legend>
        <div className={styles.options}>
          {periods.map((p) => (
            <label key={p.id} className={styles.option}>
              <input
                type="radio"
                name={`${id}-period`}
                value={p.id}
                checked={p.id === value}
                onChange={() => onChange(p.id)}
              />
              <span>{p.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className={styles.compact}>
        <label htmlFor={`${id}-select`} className={styles.legend}>
          Period
        </label>
        <select
          id={`${id}-select`}
          className={styles.select}
          value={value}
          onChange={(e) => onChange(e.target.value as PeriodId)}
        >
          {[...periods].reverse().map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </div>
      <p className="visually-hidden" aria-live="polite" data-testid="period-announcement">
        {current ? `Showing ${current.label}` : ''}
      </p>
    </div>
  );
}

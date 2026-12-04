import type { PeriodInfo } from '../domain/selectors';
import styles from './ScopeLabel.module.css';

/** "Pilot portfolio · 2026 Q4 · snapshot 31 Dec 2026" beside figures that could be misread (§10). */
export function ScopeLabel({ period, extra }: { period: PeriodInfo; extra?: string }) {
  return (
    <p className={styles.scope}>
      {period.scopeLabel} · snapshot {period.asOfText}
      {extra ? ` · ${extra}` : ''}
    </p>
  );
}

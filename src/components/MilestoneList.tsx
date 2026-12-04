import type { MilestoneItem } from '../domain/selectors';
import styles from './MilestoneList.module.css';

/**
 * Planned vs completed milestones (Architecture §10). Overdue days come from the selector and
 * are counted to the reporting snapshot date, never to today (R6b).
 */
export function MilestoneList({ milestones, asOfText }: { milestones: readonly MilestoneItem[]; asOfText: string }) {
  if (milestones.length === 0) return null;
  const anyOverdue = milestones.some((m) => m.status === 'overdue');
  return (
    <div>
      <ol className={styles.list}>
        {milestones.map((m) => (
          <li key={m.id} className={`${styles.item} ${styles[m.status]}`} data-status={m.status}>
            <span className={styles.name}>
              {m.name}
              {m.critical ? <span className={styles.critical}>critical</span> : null}
            </span>
            <span className={styles.dates}>{describe(m, asOfText)}</span>
          </li>
        ))}
      </ol>
      {anyOverdue ? (
        <p className={styles.footnote}>
          Overdue days are counted to the reporting snapshot date ({asOfText}), not today. Review trigger: more than 90
          days.
        </p>
      ) : null}
    </div>
  );
}

function describe(m: MilestoneItem, asOfText: string): string {
  switch (m.status) {
    case 'complete':
      return `Planned ${m.plannedText} · done ${m.completedText ?? ''}`;
    case 'complete_late':
      return `Planned ${m.plannedText} · done ${m.completedText ?? ''} (${m.daysLate} days late)`;
    case 'overdue':
      return `Not complete · planned ${m.plannedText} · ${m.daysOverdue} days overdue at ${asOfText}`;
    case 'not_due':
      return `Planned ${m.plannedText} · not yet due`;
  }
}

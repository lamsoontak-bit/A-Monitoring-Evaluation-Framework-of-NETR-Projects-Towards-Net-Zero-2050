import type { PeriodId } from '../domain/types';
import { serializeHash, type View } from '../state/routing';
import styles from './ViewNav.module.css';

export const VIEW_LABELS: Record<View, string> = {
  overview: 'Overview',
  projects: 'Projects',
  interventions: 'Interventions',
};

interface Props {
  current: View;
  periodId: PeriodId;
  /** Open interventions, shown as a count on the tab. */
  openCount?: number | null;
}

/**
 * The three views (Architecture §10, §12): tabs in the header on wide screens, a bar fixed to
 * the bottom below 600 px. Plain links, so the hash router handles them and Back works.
 */
export function ViewNav({ current, periodId, openCount }: Props) {
  const views: View[] = ['overview', 'projects', 'interventions'];
  return (
    <nav className={styles.nav} aria-label="Dashboard views">
      {views.map((view) => (
        <a
          key={view}
          className={styles.tab}
          href={serializeHash({ view, periodId, selectedProjectId: null, selectedInterventionId: null })}
          aria-current={view === current ? 'page' : undefined}
        >
          {VIEW_LABELS[view]}
          {view === 'interventions' && openCount ? (
            <span className={styles.count} aria-label={`${openCount} open`}>
              {openCount}
            </span>
          ) : null}
        </a>
      ))}
    </nav>
  );
}

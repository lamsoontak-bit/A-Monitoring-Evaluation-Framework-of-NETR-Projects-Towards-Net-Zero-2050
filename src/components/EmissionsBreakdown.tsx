import type { OverviewViewModel } from '../domain/selectors';
import styles from './EmissionsBreakdown.module.css';

type Breakdown = Extract<OverviewViewModel['breakdown'], { state: 'value' }>['value'];

/**
 * "Where the 0.82 comes from" (Architecture §9.1, R5): each counted project's contribution plus
 * the gap to the demo target, and why enabling projects are left out. Display only: every number
 * arrives formatted from the selector.
 */
export function EmissionsBreakdown({ data, unitText }: { data: Breakdown; unitText: string }) {
  const basis = Math.max(...data.contributions.map((c) => c.value), 0) > 0 ? sumBasis(data) : 1;
  const below = data.contributions.filter((c) => !c.meetsTarget);
  const meeting = data.contributions.filter((c) => c.meetsTarget);
  return (
    <section className={styles.panel} aria-labelledby="breakdown-title">
      <h2 id="breakdown-title" className={styles.title}>
        Where the {data.totalText} comes from
      </h2>
      <p className={styles.sub}>
        Annualised estimates, {unitText}, against a {data.targetText} demo target
      </p>
      <div className={styles.bar} data-testid="breakdown-bar">
        {data.contributions.map((c, i) => (
          <span
            key={c.projectId}
            className={`${styles.segment} ${styles[`s${i % 3}`]}`}
            style={{ width: `${(c.value / basis) * 100}%` }}
          >
            {c.shortName} {c.valueText}
          </span>
        ))}
        {data.gap !== null && data.gap > 0 ? (
          <span className={`${styles.segment} ${styles.gap}`} style={{ width: `${(data.gap / basis) * 100}%` }}>
            Gap {data.gapText}
          </span>
        ) : null}
      </div>
      <ul className={styles.list}>
        {data.contributions.map((c) => (
          <li key={c.projectId}>
            {c.name}: {c.valueText} of {c.targetText} ({c.shortfallText})
          </li>
        ))}
      </ul>
      {below.length > 0 ? (
        <p className={styles.text}>
          {below.map((c) => `${c.shortName} is ${c.shortfallText.replace(' below', ' short')} of its own ${c.targetText} demo target`).join('; ')}
          {meeting.length > 0 ? `; ${listNames(meeting.map((c) => c.shortName))} meet${meeting.length === 1 ? 's' : ''} ${meeting.length === 1 ? 'its' : 'theirs'}.` : '.'}
        </p>
      ) : null}
      {data.state === 'partial' ? (
        <p className={styles.text}>
          Partial: no estimate for {listNames(data.missing.map((p) => p.name))}. Missing values are not treated as zero.
        </p>
      ) : null}
      {data.excluded.map((p) => (
        <p key={p.projectId} className={styles.text}>
          <strong>{p.name} is an enabling project:</strong> it is tracked as a dependency and is not counted in the total,
          so its benefit is not counted twice.
        </p>
      ))}
      <p className={styles.method}>
        Emissions values are independent demonstration inputs, not calculated from the GWh shown.
      </p>
    </section>
  );
}

// Bar width basis: the larger of the summed target and the total, so segments never overflow.
function sumBasis(data: Breakdown): number {
  const total = data.contributions.reduce((s, c) => s + c.value, 0);
  return Math.max(total + Math.max(0, data.gap ?? 0), total);
}

function listNames(names: string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

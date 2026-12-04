import type { ReactNode } from 'react';
import styles from './KpiCard.module.css';

interface Props {
  label: string;
  /** Main figure (already formatted) or a ValueOrState. */
  value: ReactNode;
  /** e.g. "of 4" or "of 1.00 MtCO₂e/yr". */
  comparison?: ReactNode;
  /** Result type tag, e.g. "Estimated". */
  tag?: string | undefined;
  /** Supporting line under the figure. */
  note?: ReactNode;
  link?: { href: string; label: string } | undefined;
}

/** One KPI: value, unit/comparison, result-type tag, optional link (Architecture §10). */
export function KpiCard({ label, value, comparison, tag, note, link }: Props) {
  return (
    <section className={styles.card} aria-label={label}>
      <h2 className={styles.label}>
        {label}
        {tag ? <span className={styles.tag}>{tag}</span> : null}
      </h2>
      <p className={styles.value}>
        {value}
        {comparison ? <span className={styles.comparison}> {comparison}</span> : null}
      </p>
      {note ? <p className={styles.note}>{note}</p> : null}
      {link ? (
        <a className={styles.link} href={link.href}>
          {link.label}
        </a>
      ) : null}
    </section>
  );
}

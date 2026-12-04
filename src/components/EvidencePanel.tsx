import type { EvidenceFields } from '../domain/selectors';
import styles from './EvidencePanel.module.css';

/** The evidence behind a figure: all eight fields from Architecture §10, plus any validation note (R7). */
export function EvidencePanel({ title, evidence }: { title: string; evidence: EvidenceFields }) {
  const rows: [string, string][] = [
    ['Result type', evidence.resultType],
    ['Source', evidence.source],
    ['As of', evidence.asOfText],
    ['Unit', evidence.unit],
    ['Method', evidence.method],
    ['Confidence', evidence.confidence],
    ['Validation', evidence.label],
    ['Evidence owner', evidence.owner],
  ];
  if (evidence.baseline) rows.splice(5, 0, ['Baseline', evidence.baseline]);
  return (
    <section className={styles.panel} aria-label={title}>
      <h3 className={styles.title}>{title}</h3>
      <dl className={styles.list}>
        {rows.map(([term, detail]) => (
          <div key={term} className={styles.row}>
            <dt>{term}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
      {evidence.note ? (
        <p className={styles.note} role="note">
          {evidence.note}
        </p>
      ) : null}
    </section>
  );
}

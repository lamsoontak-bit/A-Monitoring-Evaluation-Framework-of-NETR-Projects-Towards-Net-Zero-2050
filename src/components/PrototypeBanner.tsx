import styles from './PrototypeBanner.module.css';

/** Banner on every view that cannot be dismissed (Architecture §9.4). */
export const BANNER_TEXT = 'Illustrative capstone prototype. Not official NETR data.';

export function PrototypeBanner() {
  return (
    <p role="note" className={styles.banner}>
      <strong>{BANNER_TEXT}</strong>{' '}
      <span className={styles.detail}>All projects, figures, owners and dates are synthetic demonstration values.</span>
    </p>
  );
}

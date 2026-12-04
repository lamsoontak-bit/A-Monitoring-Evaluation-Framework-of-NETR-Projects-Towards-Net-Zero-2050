import type { MouseEvent, ReactNode } from 'react';
import styles from './AppLayout.module.css';
import { PrototypeBanner } from './PrototypeBanner';

interface Props {
  periodControl: ReactNode;
  nav: ReactNode;
  children: ReactNode;
}

/**
 * Page frame (Architecture §9.4, §12): skip link, banner, navy header with the period control
 * and view tabs, main content, and a footer with provenance, method caveat and build SHA.
 */
export function AppLayout({ periodControl, nav, children }: Props) {
  return (
    <div className={styles.page}>
      <a className={styles.skip} href="#main-content" onClick={skipToMain}>
        Skip to main content
      </a>
      <PrototypeBanner />
      <header className={styles.header}>
        <div className={styles.bar}>
          <p className={styles.brand}>NETR Outcomes</p>
          {periodControl}
        </div>
        {nav}
      </header>
      <main id="main-content" className={styles.main} tabIndex={-1}>
        {children}
      </main>
      <footer className={styles.footer}>
        <p>
          All records are synthetic demonstration data. Emissions values are independent demonstration inputs, not
          calculated from the GWh shown; annualised estimates are rates at each quarter end and must not be added
          together. Suggested actions are for human review; decisions are made outside this tool. No national Net Zero
          2050 verdict is made or implied.
        </p>
        <p>
          Build <code>{__COMMIT_SHA__}</code>
        </p>
      </footer>
    </div>
  );
}

// The hash router owns the URL hash, so the skip link moves focus without changing it.
function skipToMain(event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault();
  document.getElementById('main-content')?.focus();
}

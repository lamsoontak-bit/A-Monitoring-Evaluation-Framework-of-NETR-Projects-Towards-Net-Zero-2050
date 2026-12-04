// Policy Interventions (Architecture §9.3; artboard 5). Read-only queue of seeded, proposed
// responses with the R6c rule check. No control here creates, sends or approves anything (P5).
import { useEffect, useRef } from 'react';
import { ScopeLabel } from '../../components/ScopeLabel';
import { StatusBadge } from '../../components/StatusBadge';
import { ValueOrState } from '../../components/ValueOrState';
import { STATE_TEXT } from '../../domain/format';
import type { InterventionCard, InterventionsViewModel } from '../../domain/selectors';
import styles from './PolicyInterventions.module.css';

export function PolicyInterventions({ vm }: { vm: InterventionsViewModel }) {
  const p = vm.period;
  return (
    <div className={styles.view}>
      <ScopeLabel period={p} />
      <h1 className={styles.title}>Policy interventions</h1>
      <p className={styles.headline}>{vm.headline}</p>

      {vm.counts.state === 'value' ? (
        <dl className={styles.counts} aria-label="Intervention status counts">
          <div>
            <dt>Open</dt>
            <dd>{vm.counts.value.open}</dd>
          </div>
          <div>
            <dt>In review</dt>
            <dd>{vm.counts.value.inReview}</dd>
          </div>
          <div>
            <dt>Closed</dt>
            <dd>{vm.counts.value.closed}</dd>
          </div>
        </dl>
      ) : (
        <p>
          <ValueOrState state="not_available" text={STATE_TEXT.notAvailableForPeriod} />
        </p>
      )}

      <p className={styles.review}>
        <strong>Suggested actions for human review.</strong> {vm.note.replace('Suggested actions for human review. ', '')}
      </p>

      {vm.cards.map((card) => (
        <Card key={card.id} card={card} periodId={p.id} selected={card.id === vm.selectedInterventionId} />
      ))}

      {vm.summaryWarningNote ? <p className={styles.footnote}>{vm.summaryWarningNote}</p> : null}
    </div>
  );
}

function Card({ card: c, periodId, selected }: { card: InterventionCard; periodId: string; selected: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  // Arriving at a selected intervention (e.g. from a project) moves focus to it.
  useEffect(() => {
    if (selected) heading.current?.focus();
  }, [selected]);
  const headingId = `card-${c.id}`;
  return (
    <article
      className={`${styles.card} ${selected ? styles.selected : ''}`}
      aria-labelledby={headingId}
      aria-current={selected ? 'true' : undefined}
    >
      <header className={styles.cardHeader}>
        <h2 id={headingId} ref={heading} tabIndex={-1} className={styles.cardTitle}>
          {c.id} · {c.title}
        </h2>
        <StatusBadge kind="intervention" status="open" label={c.statusLabel} />
        <a className={styles.project} href={`#projects/${periodId}/${c.project.projectId}`}>
          {c.project.name} <span aria-hidden="true">→</span>
        </a>
      </header>
      <dl className={styles.fields}>
        <div>
          <dt>Trigger</dt>
          <dd>{c.triggerText}</dd>
        </div>
        <div>
          <dt>Evidence</dt>
          <dd>
            <ul className={styles.evidence}>
              {c.evidence.map((e) => (
                <li key={e.id}>
                  <strong>{e.text}</strong>
                  {e.meta ? ` · ${e.meta}` : ''} <span className={styles.id}>({e.id})</span>
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <div>
          <dt>Rule check</dt>
          <dd className={c.ruleCheck.status === 'confirmed' ? styles.confirmed : styles.notConfirmed}>
            {c.ruleCheck.message}
          </dd>
        </div>
        <div>
          <dt>Reason</dt>
          <dd>{c.reason}</dd>
        </div>
        <div>
          <dt>Proposed action</dt>
          <dd>
            <strong>{c.proposedAction}</strong>
          </dd>
        </div>
        <div>
          <dt>Action owner</dt>
          <dd>{c.actionOwnerRole}</dd>
        </div>
        <div>
          <dt>Decision authority</dt>
          <dd>{c.decisionAuthorityRole}</dd>
        </div>
        <div>
          <dt>Follow-up due</dt>
          <dd>
            <strong>{c.dueText}</strong>
          </dd>
        </div>
        <div>
          <dt>How follow-up is verified</dt>
          <dd>{c.followUpEvidenceNeeded}</dd>
        </div>
      </dl>
    </article>
  );
}

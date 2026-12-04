// Project Performance (Architecture §9.2; artboards 3, 4). Comparison table plus the detail
// panel for the selected project. Renders the selector's view-model; computes nothing (§5).
import { useEffect, useRef } from 'react';
import { EvidencePanel } from '../../components/EvidencePanel';
import { MilestoneList } from '../../components/MilestoneList';
import { ScopeLabel } from '../../components/ScopeLabel';
import { StatusBadge } from '../../components/StatusBadge';
import { ValueOrState } from '../../components/ValueOrState';
import { STATE_TEXT } from '../../domain/format';
import type { Available, ProjectDetail, ProjectsViewModel } from '../../domain/selectors';
import styles from './ProjectPerformance.module.css';

const NA_PERIOD = STATE_TEXT.notAvailableForPeriod;

export function ProjectPerformance({ vm }: { vm: ProjectsViewModel }) {
  const p = vm.period;
  return (
    <div className={styles.view}>
      <ScopeLabel period={p} />
      <h1 className={styles.title}>Project performance</h1>
      <p className={styles.lead}>
        Delivery and outcomes are judged separately. A project can be on schedule and still miss its outcome.
      </p>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <caption className="visually-hidden">Projects in {p.label}: schedule, output, outcome, evidence and dependency</caption>
          <thead>
            <tr>
              <th scope="col">Project</th>
              <th scope="col">Schedule</th>
              <th scope="col">Physical output</th>
              <th scope="col">Primary outcome</th>
              <th scope="col">Evidence</th>
              <th scope="col">Dependency</th>
            </tr>
          </thead>
          <tbody>
            {vm.rows.map((r) => (
              <tr
                key={r.projectId}
                className={vm.selected?.projectId === r.projectId ? styles.selected : undefined}
                aria-current={vm.selected?.projectId === r.projectId ? 'true' : undefined}
              >
                <th scope="row" data-label="Project">
                  <a href={`#projects/${p.id}/${r.projectId}`} className={styles.rowLink}>
                    {r.name}
                  </a>
                  <span className={styles.code}>{r.codeLabel}</span>
                </th>
                <td data-label="Schedule">
                  {r.schedule.state === 'value' ? (
                    <StatusBadge kind="schedule" status={r.schedule.value.status} />
                  ) : (
                    <ValueOrState state="not_available" text={NA_PERIOD} />
                  )}
                </td>
                <td data-label="Physical output">{show(r.physicalOutput, (v) => v)}</td>
                <td data-label="Primary outcome">
                  {r.outcome.state === 'value' ? (
                    <>
                      <StatusBadge kind="outcome" status={r.outcome.value.status} />
                      <span className={styles.cellNote}>{r.outcome.value.summary}</span>
                    </>
                  ) : (
                    <ValueOrState state="not_available" text={NA_PERIOD} />
                  )}
                </td>
                <td data-label="Evidence">{show(r.evidence, (v) => v.label)}</td>
                <td data-label="Dependency">{r.dependencyText}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {vm.selected ? (
        <Detail detail={vm.selected} periodId={p.id} asOfText={p.asOfText} />
      ) : (
        <p className={styles.hint}>Select a project for its milestones, evidence, dependencies and linked intervention.</p>
      )}
    </div>
  );
}

function show<T>(a: Available<T>, render: (v: T) => string) {
  return a.state === 'value' ? render(a.value) : <ValueOrState state="not_available" text={NA_PERIOD} />;
}

function Detail({ detail: d, periodId, asOfText }: { detail: ProjectDetail; periodId: string; asOfText: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  // Selecting a project moves focus to its detail heading (§9.2, T15).
  useEffect(() => {
    heading.current?.focus();
  }, [d.projectId]);

  return (
    <section className={styles.detail} aria-labelledby="project-detail-title">
      <h2 id="project-detail-title" ref={heading} tabIndex={-1} className={styles.detailTitle}>
        {d.name}
      </h2>
      <p className={styles.facts}>
        Lever: {d.lever} · Region: {d.region} · Outcome owner: {d.ownerRole}
      </p>
      <p className={styles.description}>{d.description}</p>

      <div className={styles.grid}>
        <section className={styles.block} aria-labelledby="impl-title">
          <h3 id="impl-title" className={styles.blockTitle}>
            Implementation{' '}
            {d.schedule.state === 'value' ? <StatusBadge kind="schedule" status={d.schedule.value.status} /> : null}
          </h3>
          <p>{show(d.physicalOutput, (v) => v)}</p>
          <MilestoneList milestones={d.milestones} asOfText={asOfText} />
        </section>

        <section className={styles.block} aria-labelledby="outcome-title">
          <h3 id="outcome-title" className={styles.blockTitle}>
            Outcome{' '}
            {d.outcome.state === 'value' ? <StatusBadge kind="outcome" status={d.outcome.value.status} /> : null}
          </h3>
          {d.outcome.state === 'value' ? (
            <>
              <p className={styles.metric}>{d.outcome.value.metricName}</p>
              <p className={styles.big}>
                {d.outcome.value.valueText === STATE_TEXT.notAvailable ? (
                  <ValueOrState state="not_available" />
                ) : (
                  d.outcome.value.valueText
                )}
              </p>
              {d.outcome.value.attainmentPct !== null ? (
                <p className={styles.small}>
                  {d.outcome.value.percentText} of target · {d.outcome.value.shortfallText}
                  {d.outcome.value.belowReviewThreshold ? '. Below the 90% review threshold.' : ''}
                </p>
              ) : (
                <p className={styles.small}>Attainment not available: no result recorded. This is not a zero.</p>
              )}
              <EvidencePanel title="Evidence for the outcome figure" evidence={d.outcome.value.evidence} />
            </>
          ) : (
            <p>
              <ValueOrState state="not_available" text={NA_PERIOD} />
            </p>
          )}
        </section>

        <section className={styles.block} aria-labelledby="emissions-title">
          <h3 id="emissions-title" className={styles.blockTitle}>
            Emissions contribution
          </h3>
          {d.emissions.state === 'value' ? (
            <>
              <p className={styles.big}>{d.emissions.valueText}</p>
              <p className={styles.small}>{d.emissions.percentText} of its demo target · annualised estimate, counted in the portfolio total.</p>
            </>
          ) : d.emissions.state === 'not_applicable' ? (
            <>
              <p>
                <ValueOrState state="not_applicable" text={d.emissions.text} />
              </p>
              <p className={styles.small}>{d.emissions.note}</p>
            </>
          ) : (
            <p>
              <ValueOrState state="not_available" text={NA_PERIOD} />
            </p>
          )}
        </section>

        <section className={styles.block} aria-labelledby="risk-title">
          <h3 id="risk-title" className={styles.blockTitle}>
            Risk and dependencies
          </h3>
          <p>{show(d.riskSummary, (v) => v)}</p>
          {d.dependsOn.length > 0 ? (
            <div>
              <p className={styles.label}>Depends on</p>
              <ul className={styles.links}>
                {d.dependsOn.map((x) => (
                  <li key={x.projectId}>
                    <a href={`#projects/${periodId}/${x.projectId}`}>{x.name}</a> · {x.scheduleLabel}
                    {x.daysOverdue !== null ? ` · ${x.daysOverdue} days overdue` : ''}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {d.enables.length > 0 ? (
            <div>
              <p className={styles.label}>Enables</p>
              <ul className={styles.links}>
                {d.enables.map((x) => (
                  <li key={x.projectId}>
                    <a href={`#projects/${periodId}/${x.projectId}`}>{x.name}</a> · {x.outcomeLabel} · {x.percentText}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {d.intervention ? (
            <a className={styles.intervention} href={`#interventions/${periodId}/${d.intervention.id}`}>
              View intervention {d.intervention.id} · {d.intervention.statusLabel} · due {d.intervention.dueText}
            </a>
          ) : (
            <p className={styles.small}>No intervention for this project in this period.</p>
          )}
        </section>
      </div>
    </section>
  );
}

// Portfolio Overview (Architecture §9.1; artboards 1, 2, 6). Renders the selector's view-model;
// computes nothing (§5).
import { EmissionsBreakdown } from '../../components/EmissionsBreakdown';
import { KpiCard } from '../../components/KpiCard';
import { ScopeLabel } from '../../components/ScopeLabel';
import { StatusBadge } from '../../components/StatusBadge';
import { TrendChart } from '../../components/TrendChart';
import { ValueOrState } from '../../components/ValueOrState';
import { STATE_TEXT } from '../../domain/format';
import type { OverviewViewModel } from '../../domain/selectors';
import styles from './PortfolioOverview.module.css';

const NA_PERIOD = STATE_TEXT.notAvailableForPeriod;

export function PortfolioOverview({ vm }: { vm: OverviewViewModel }) {
  const p = vm.period;
  const latest = vm.latestPeriodId;
  return (
    <div className={styles.view}>
      <ScopeLabel period={p} extra={p.hasProjectDetail ? `${vm.projectCount} projects` : 'portfolio estimate only'} />
      <h1 className={styles.title}>Portfolio overview</h1>
      <p className={styles.headline}>{vm.headline}</p>

      {vm.coverageNote ? (
        <div className={styles.coverage}>
          <p>{vm.coverageNote}</p>
          {latest !== p.id ? (
            <a className={styles.latest} href={`#overview/${latest}`}>
              Go to latest period ({labelOf(vm, latest)})
            </a>
          ) : null}
        </div>
      ) : null}

      <div className={styles.kpis}>
        <KpiCard
          label="Projects on schedule"
          value={
            vm.onSchedule.state === 'value' ? (
              vm.onSchedule.value.count
            ) : (
              <ValueOrState state="not_available" text={NA_PERIOD} />
            )
          }
          comparison={vm.onSchedule.state === 'value' ? `of ${vm.onSchedule.value.total}` : undefined}
          note={
            vm.onSchedule.state === 'value' && vm.onSchedule.value.delayed.length > 0
              ? `Not on schedule: ${vm.onSchedule.value.delayed.map((d) => d.name).join(', ')}`
              : vm.onScheduleNote
          }
        />
        <KpiCard
          label="Outcome gap or risk"
          value={
            vm.outcomeIssues.state === 'value' ? (
              vm.outcomeIssues.value.count
            ) : (
              <ValueOrState state="not_available" text={NA_PERIOD} />
            )
          }
          comparison={vm.outcomeIssues.state === 'value' ? `of ${vm.outcomeIssues.value.total}` : undefined}
          note={vm.outcomeIssues.state === 'value' ? vm.outcomeIssues.value.detailText : vm.outcomeIssuesNote}
        />
        <KpiCard
          label="Avoided emissions"
          tag={vm.emissions.resultTypeLabel}
          value={
            vm.emissions.value === null ? <ValueOrState state="not_available" /> : vm.emissions.valueText
          }
          comparison={`of ${vm.emissions.targetText} ${vm.emissions.unitText}`}
          note={`${vm.emissions.percentText} of demo target · ${vm.emissions.shortfallText}`}
        />
        <KpiCard
          label="Open interventions"
          value={
            vm.openInterventions.state === 'value' ? (
              vm.openInterventions.value.count
            ) : (
              <ValueOrState state="not_available" text={NA_PERIOD} />
            )
          }
          note={
            vm.openInterventions.state === 'value'
              ? vm.openInterventions.value.firstDueText
                ? `Open / proposed · first due ${vm.openInterventions.value.firstDueText}`
                : vm.openInterventionsNote
              : vm.openInterventionsNote
          }
          link={vm.openInterventions.state === 'value' ? { href: `#interventions/${p.id}`, label: 'View queue' } : undefined}
        />
      </div>

      <div className={styles.columns}>
        <section className={styles.chart} aria-label="Portfolio trend">
          <TrendChart rows={vm.trend} summary={vm.trendSummary} unitText={vm.emissions.unitText} />
        </section>

        {p.hasProjectDetail ? (
          <section className={styles.attention} aria-labelledby="attention-title">
            <h2 id="attention-title" className={styles.panelTitle}>
              Needs attention
            </h2>
            {vm.alerts.length === 0 && !vm.summaryWarning ? <p>No project has an outcome gap or risk.</p> : null}
            <ul className={styles.alerts}>
              {vm.alerts.map((a) => (
                <li key={a.projectId} className={styles.alert}>
                  <p className={styles.alertName}>{a.name}</p>
                  <p className={styles.badges}>
                    <StatusBadge kind="schedule" status={a.scheduleStatus} />{' '}
                    <StatusBadge kind="outcome" status={a.outcomeStatus} />
                  </p>
                  <p className={styles.alertText}>
                    {a.daysOverdue !== null
                      ? `${a.physicalOutputSummary}. Critical milestone ${a.daysOverdue} days overdue at snapshot. `
                      : `${a.physicalOutputSummary}, but ${a.outcomeSummary}. `}
                    {firstSentence(a.riskSummary)}
                  </p>
                  <a className={styles.alertLink} href={`#projects/${p.id}/${a.projectId}`}>
                    Open {a.name} <span aria-hidden="true">→</span>
                  </a>
                </li>
              ))}
              {vm.summaryWarning ? (
                <li className={`${styles.alert} ${styles.summary}`}>
                  <p className={styles.alertName}>Portfolio summary warning</p>
                  <p className={styles.alertText}>{vm.summaryWarning}</p>
                </li>
              ) : null}
            </ul>
          </section>
        ) : null}
      </div>

      {vm.breakdown.state === 'value' ? (
        <EmissionsBreakdown data={vm.breakdown.value} unitText={vm.emissions.unitText} />
      ) : null}
    </div>
  );
}

function labelOf(vm: OverviewViewModel, periodId: string): string {
  return vm.trend.find((r) => r.periodId === periodId)?.label ?? periodId;
}

function firstSentence(text: string): string {
  const match = /^[^.]*\./.exec(text);
  return match ? match[0] : text;
}

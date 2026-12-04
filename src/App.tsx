// App shell (Architecture §9.4, §10): layout, period control and view navigation, driven by
// the single app state. The three views are filled in by T14–T16.
import { AppLayout } from './components/AppLayout';
import { PeriodSelector } from './components/PeriodSelector';
import { ScopeLabel } from './components/ScopeLabel';
import { VIEW_LABELS, ViewNav } from './components/ViewNav';
import { selectInterventions, selectOverview } from './domain/selectors';
import { useAppState } from './state/AppState';

const VIEW_TITLES = {
  overview: 'Portfolio overview',
  projects: 'Project performance',
  interventions: 'Policy interventions',
} as const;

export function App() {
  const { state, dispatch, seed } = useAppState();
  const overview = selectOverview(seed, state.periodId);
  const interventions = selectInterventions(seed, state.periodId, null);
  const openCount = interventions.counts.state === 'value' ? interventions.counts.value.open : null;

  return (
    <AppLayout
      periodControl={
        <PeriodSelector
          periods={seed.periods}
          value={state.periodId}
          onChange={(periodId) => dispatch({ type: 'setPeriod', periodId })}
        />
      }
      nav={<ViewNav current={state.view} periodId={state.periodId} openCount={openCount} />}
    >
      <ScopeLabel period={overview.period} />
      <h1>{VIEW_TITLES[state.view]}</h1>
      <p>
        {VIEW_LABELS[state.view]} view for {overview.period.label}. Content is added in later build tickets.
      </p>
    </AppLayout>
  );
}

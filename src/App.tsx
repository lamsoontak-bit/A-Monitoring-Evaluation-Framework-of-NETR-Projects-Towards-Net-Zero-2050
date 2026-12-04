// App shell (Architecture §9.4, §10): layout, period control and view navigation, driven by
// the single app state. Each view receives its view-model from the selectors (§5).
import { AppLayout } from './components/AppLayout';
import { PeriodSelector } from './components/PeriodSelector';
import { ScopeLabel } from './components/ScopeLabel';
import { ViewNav } from './components/ViewNav';
import { selectInterventions, selectOverview, selectProjects } from './domain/selectors';
import { useAppState } from './state/AppState';
import { PortfolioOverview } from './views/PortfolioOverview/PortfolioOverview';
import { ProjectPerformance } from './views/ProjectPerformance/ProjectPerformance';

const PENDING_TITLES = {
  interventions: 'Policy interventions',
} as const;

export function App() {
  const { state, dispatch, seed } = useAppState();
  const overview = selectOverview(seed, state.periodId);
  const interventions = selectInterventions(seed, state.periodId, state.selectedInterventionId);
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
      {state.view === 'overview' ? (
        <PortfolioOverview vm={overview} />
      ) : state.view === 'projects' ? (
        <ProjectPerformance vm={selectProjects(seed, state.periodId, state.selectedProjectId)} />
      ) : (
        <>
          <ScopeLabel period={overview.period} />
          <h1>{PENDING_TITLES[state.view]}</h1>
        </>
      )}
    </AppLayout>
  );
}

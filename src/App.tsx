// App shell (Architecture §9.4, §10): layout, period control and view navigation, driven by
// the single app state. Each view receives its view-model from the selectors (§5).
import { AppLayout } from './components/AppLayout';
import { PeriodSelector } from './components/PeriodSelector';
import { ViewNav } from './components/ViewNav';
import { selectInterventions, selectOverview, selectProjects } from './domain/selectors';
import { useAppState } from './state/AppState';
import { PolicyInterventions } from './views/PolicyInterventions/PolicyInterventions';
import { PortfolioOverview } from './views/PortfolioOverview/PortfolioOverview';
import { ProjectPerformance } from './views/ProjectPerformance/ProjectPerformance';

export function App() {
  const { state, dispatch, seed } = useAppState();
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
        <PortfolioOverview vm={selectOverview(seed, state.periodId)} />
      ) : state.view === 'projects' ? (
        <ProjectPerformance vm={selectProjects(seed, state.periodId, state.selectedProjectId)} />
      ) : (
        <PolicyInterventions vm={interventions} />
      )}
    </AppLayout>
  );
}

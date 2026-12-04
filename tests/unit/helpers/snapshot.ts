// Test helper: a valid ProjectSnapshot with overrides.
import type { ProjectSnapshot } from '../../../src/domain/types';

export function snap(overrides: Partial<ProjectSnapshot> & Pick<ProjectSnapshot, 'projectId'>): ProjectSnapshot {
  return {
    periodId: '2026-Q4',
    scheduleStatus: 'on_schedule',
    physicalOutputSummary: 'Output',
    primaryOutcomeMetricId: `${overrides.projectId}-OUT`,
    outcomeStatus: 'meets_target',
    riskSummary: 'None.',
    dependencyProjectIds: [],
    provenance: 'synthetic',
    ...overrides,
  };
}

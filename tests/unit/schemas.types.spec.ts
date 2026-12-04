// T03 acceptance: "Schemas mirror the types (a type test fails if they drift)".
// These assertions are checked by `tsc --noEmit` (CI "Type-check" step), not at runtime.
import { describe, expectTypeOf, it } from 'vitest';
import type { z } from 'zod';
import type {
  InterventionSchema,
  MetricObservationSchema,
  MilestoneSchema,
  PeriodSchema,
  PortfolioTrendPointSchema,
  ProjectSchema,
  ProjectSnapshotSchema,
  SeedSchema,
} from '../../src/domain/schemas';
import type {
  Intervention,
  MetricObservation,
  Milestone,
  Period,
  PortfolioTrendPoint,
  Project,
  ProjectSnapshot,
  Seed,
} from '../../src/domain/types';

describe('schemas mirror types.ts exactly', () => {
  it('Period', () => expectTypeOf<z.infer<typeof PeriodSchema>>().toEqualTypeOf<Period>());
  it('Project', () => expectTypeOf<z.infer<typeof ProjectSchema>>().toEqualTypeOf<Project>());
  it('Milestone', () =>
    expectTypeOf<z.infer<typeof MilestoneSchema>>().toEqualTypeOf<Milestone>());
  it('ProjectSnapshot', () =>
    expectTypeOf<z.infer<typeof ProjectSnapshotSchema>>().toEqualTypeOf<ProjectSnapshot>());
  it('MetricObservation', () =>
    expectTypeOf<z.infer<typeof MetricObservationSchema>>().toEqualTypeOf<MetricObservation>());
  it('PortfolioTrendPoint', () =>
    expectTypeOf<z.infer<typeof PortfolioTrendPointSchema>>().toEqualTypeOf<PortfolioTrendPoint>());
  it('Intervention', () =>
    expectTypeOf<z.infer<typeof InterventionSchema>>().toEqualTypeOf<Intervention>());
  it('Seed', () => expectTypeOf<z.infer<typeof SeedSchema>>().toEqualTypeOf<Seed>());
});

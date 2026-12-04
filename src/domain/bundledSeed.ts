// Today's seed source: the seven JSON files in data/, bundled at build time (Architecture §3).
// A future data adapter replaces this file only; it still hands RawSeedFiles to loadSeed (§17).
import interventions from '../../data/interventions.json';
import observations from '../../data/metric-observations.json';
import milestones from '../../data/milestones.json';
import periods from '../../data/periods.json';
import trend from '../../data/portfolio-trend.json';
import snapshots from '../../data/project-snapshots.json';
import projects from '../../data/projects.json';
import { loadSeed, type IndexedSeed, type RawSeedFiles } from './loadSeed';

export const bundledSeedFiles: RawSeedFiles = {
  periods,
  projects,
  milestones,
  snapshots,
  observations,
  trend,
  interventions,
};

let cached: IndexedSeed | undefined;

/** The validated, indexed bundled seed. Loaded once; throws SeedValidationError if invalid. */
export function getBundledSeed(): IndexedSeed {
  cached ??= loadSeed(bundledSeedFiles);
  return cached;
}

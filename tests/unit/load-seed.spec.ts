// T05 acceptance: loadSeed validates, checks cross-references and indexes the seed;
// broken input fails with messages naming the file and record (Architecture §5, §13, §17).
import { describe, expect, it } from 'vitest';
import { bundledSeedFiles, getBundledSeed } from '../../src/domain/bundledSeed';
import {
  loadSeed,
  SeedValidationError,
  type RawSeedFiles,
  type SeedIssue,
} from '../../src/domain/loadSeed';

type Row = Record<string, unknown>;

/** Deep copy of the bundled files, with one file's rows editable. */
function broken(edit: (files: Record<keyof RawSeedFiles, Row[]>) => void): RawSeedFiles {
  const files = structuredClone(bundledSeedFiles) as Record<keyof RawSeedFiles, Row[]>;
  edit(files);
  return files;
}

function issuesOf(raw: RawSeedFiles): readonly SeedIssue[] {
  try {
    loadSeed(raw);
  } catch (error) {
    if (error instanceof SeedValidationError) return error.issues;
    throw error;
  }
  throw new Error('Expected loadSeed to throw SeedValidationError');
}

function row(files: Record<keyof RawSeedFiles, Row[]>, key: keyof RawSeedFiles, match: (r: Row) => boolean): Row {
  const found = files[key].find(match);
  if (!found) throw new Error(`fixture row not found in ${key}`);
  return found;
}

describe('bundled seed', () => {
  const seed = getBundledSeed();

  it('loads and indexes every file', () => {
    expect(seed.periodsById.size).toBe(4);
    expect(seed.projectsById.size).toBe(4);
    expect(seed.milestonesById.size).toBe(8);
    expect(seed.observationsById.size).toBe(8);
    expect(seed.interventionsById.size).toBe(2);
    expect(seed.trendByPeriod.size).toBe(4);
  });

  it('by-period maps hold every period, empty for Q1–Q3', () => {
    expect(seed.snapshotsByPeriod.get('2026-Q4')).toHaveLength(4);
    for (const id of ['2026-Q1', '2026-Q2', '2026-Q3'] as const) {
      expect(seed.snapshotsByPeriod.get(id)).toEqual([]);
      expect(seed.observationsByPeriod.get(id)).toEqual([]);
      expect(seed.interventionsByPeriod.get(id)).toEqual([]);
    }
  });

  it('groups milestones by project', () => {
    expect(seed.milestonesByProject.get('GRID')?.map((m) => m.id)).toEqual(['GRID-M1', 'GRID-M2', 'GRID-M3']);
    expect(seed.milestonesByProject.get('EFF')?.map((m) => m.id)).toEqual(['EFF-M1']);
  });

  it('is loaded once', () => {
    expect(getBundledSeed()).toBe(seed);
  });
});

describe('cross-references resolve (§6.3)', () => {
  it('passes on the bundled seed', () => {
    expect(() => loadSeed(bundledSeedFiles)).not.toThrow();
  });

  it('unknown project on a milestone', () => {
    const issues = issuesOf(broken((f) => (row(f, 'milestones', (r) => r.id === 'SOL-M1').projectId = 'SUN')));
    expect(issues).toContainEqual({
      file: 'data/milestones.json',
      record: 'SOL-M1',
      field: 'projectId',
      message: 'Unknown project "SUN"',
    });
  });

  it('unknown period on an observation', () => {
    const issues = issuesOf(broken((f) => (row(f, 'observations', (r) => r.id === 'BIO-Q4-GEN').periodId = '2027-Q1')));
    expect(issues).toContainEqual(
      expect.objectContaining({ file: 'data/metric-observations.json', record: 'BIO-Q4-GEN', field: 'periodId' }),
    );
  });

  it('primary outcome that does not exist, or belongs to another project', () => {
    const missing = issuesOf(
      broken((f) => (row(f, 'snapshots', (r) => r.projectId === 'EFF').primaryOutcomeMetricId = 'EFF-Q4-NOPE')),
    );
    expect(missing).toContainEqual(
      expect.objectContaining({ file: 'data/project-snapshots.json', record: 'EFF @ 2026-Q4', field: 'primaryOutcomeMetricId' }),
    );
    const wrong = issuesOf(
      broken((f) => (row(f, 'snapshots', (r) => r.projectId === 'EFF').primaryOutcomeMetricId = 'BIO-Q4-GEN')),
    );
    expect(wrong[0]?.message).toContain('belongs to BIO @ 2026-Q4');
  });

  it('primary outcome must be an outcome metric, not emissions', () => {
    const issues = issuesOf(
      broken((f) => (row(f, 'snapshots', (r) => r.projectId === 'SOL').primaryOutcomeMetricId = 'SOL-Q4-CO2')),
    );
    expect(issues[0]?.message).toBe('"SOL-Q4-CO2" has metric type "emissions"; a primary outcome must be an outcome metric');
  });

  it('unknown or self dependency', () => {
    const unknown = issuesOf(broken((f) => (row(f, 'snapshots', (r) => r.projectId === 'SOL').dependencyProjectIds = ['GRIDX'])));
    expect(unknown).toContainEqual(
      expect.objectContaining({ record: 'SOL @ 2026-Q4', field: 'dependencyProjectIds', message: 'Unknown project "GRIDX"' }),
    );
    const self = issuesOf(broken((f) => (row(f, 'snapshots', (r) => r.projectId === 'SOL').dependencyProjectIds = ['SOL'])));
    expect(self[0]?.message).toBe('A project cannot depend on itself');
  });

  it('dangling or foreign evidence on an intervention', () => {
    const dangling = issuesOf(broken((f) => (row(f, 'interventions', (r) => r.id === 'INT-SOL').evidenceIds = ['NOPE'])));
    expect(dangling).toContainEqual(
      expect.objectContaining({ file: 'data/interventions.json', record: 'INT-SOL', field: 'evidenceIds' }),
    );
    const foreign = issuesOf(broken((f) => (row(f, 'interventions', (r) => r.id === 'INT-SOL').evidenceIds = ['GRID-M3'])));
    expect(foreign[0]?.message).toBe('Evidence "GRID-M3" belongs to project GRID, not SOL');
  });

  it('duplicate IDs and duplicate snapshots', () => {
    const dupId = issuesOf(broken((f) => (row(f, 'milestones', (r) => r.id === 'SOL-M2').id = 'SOL-M1')));
    expect(dupId).toContainEqual(expect.objectContaining({ record: 'SOL-M1', message: 'Duplicate ID' }));
    const dupSnap = issuesOf(broken((f) => f.snapshots.push(structuredClone(row(f, 'snapshots', (r) => r.projectId === 'BIO')))));
    expect(dupSnap[0]).toMatchObject({ record: 'BIO @ 2026-Q4', message: 'Duplicate snapshot for this project and period' });
  });

  it('every period needs exactly one trend point', () => {
    const issues = issuesOf(broken((f) => (f.trend = f.trend.filter((t) => t.periodId !== '2026-Q2'))));
    expect(issues).toContainEqual(
      expect.objectContaining({ file: 'data/portfolio-trend.json', record: '2026-Q2', message: 'Missing trend point for period "2026-Q2"' }),
    );
  });

  it('periods without project detail cannot hold project records (P2)', () => {
    const issues = issuesOf(
      broken((f) => (row(f, 'interventions', (r) => r.id === 'INT-GRID').periodId = '2026-Q3')),
    );
    expect(issues[0]?.message).toBe('Period "2026-Q3" has no project detail, so it cannot hold this record');
  });
});

describe('schema failures name the file and record', () => {
  it('bad enum in a snapshot', () => {
    const issues = issuesOf(broken((f) => (row(f, 'snapshots', (r) => r.projectId === 'SOL').scheduleStatus = 'late')));
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ file: 'data/project-snapshots.json', record: 'SOL @ 2026-Q4', field: 'scheduleStatus' });
  });

  it('missing nullable field in an observation', () => {
    const issues = issuesOf(broken((f) => delete row(f, 'observations', (r) => r.id === 'GRID-Q4-CAP').value));
    expect(issues[0]).toMatchObject({ file: 'data/metric-observations.json', record: 'GRID-Q4-CAP', field: 'value' });
  });

  it('error message lists every issue on its own line', () => {
    const raw = broken((f) => {
      row(f, 'projects', (r) => r.id === 'EFF').emissionsTreatment = 'maybe';
      row(f, 'periods', (r) => r.id === '2026-Q1').asOfDate = '2026-02-30';
    });
    expect(() => loadSeed(raw)).toThrow(SeedValidationError);
    try {
      loadSeed(raw);
    } catch (error) {
      const message = (error as Error).message;
      expect(message).toContain('Seed validation failed (2 issues)');
      expect(message).toContain('- data/projects.json › EFF › emissionsTreatment:');
      expect(message).toContain('- data/periods.json › 2026-Q1 › asOfDate:');
    }
  });

  it('a file that is not an array', () => {
    const issues = issuesOf({ ...bundledSeedFiles, trend: { not: 'an array' } });
    expect(issues[0]).toMatchObject({ file: 'data/portfolio-trend.json', record: '(whole file)' });
  });
});

describe('swappable source (§17)', () => {
  it('accepts raw files from any source, not just the bundled JSON', () => {
    const fromAdapter: RawSeedFiles = JSON.parse(JSON.stringify(bundledSeedFiles));
    const seed = loadSeed(fromAdapter);
    expect(seed.projectsById.get('SOL')?.name).toBe('Solar Pilot');
  });
});

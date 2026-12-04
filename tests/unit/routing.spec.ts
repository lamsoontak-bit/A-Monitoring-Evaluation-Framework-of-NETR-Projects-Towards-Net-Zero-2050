// T11 acceptance: hash routing and the app state reducer (Architecture §7).
import { describe, expect, it } from 'vitest';
import { getBundledSeed } from '../../src/domain/bundledSeed';
import {
  createReducer,
  defaultState,
  parseHash,
  routeContextFrom,
  serializeHash,
  type AppState,
} from '../../src/state/routing';

const ctx = routeContextFrom(getBundledSeed());
const reducer = createReducer(ctx);
const DEFAULT: AppState = { periodId: '2026-Q4', view: 'overview', selectedProjectId: null, selectedInterventionId: null };

describe('hash form #<view>/<period>[/<id>]', () => {
  it.each([
    ['#overview/2026-Q4', DEFAULT],
    ['#overview/2026-Q2', { ...DEFAULT, periodId: '2026-Q2' }],
    ['#projects/2026-Q4', { ...DEFAULT, view: 'projects' }],
    ['#projects/2026-Q4/SOL', { ...DEFAULT, view: 'projects', selectedProjectId: 'SOL' }],
    ['#projects/2026-Q2/GRID', { ...DEFAULT, periodId: '2026-Q2', view: 'projects', selectedProjectId: 'GRID' }],
    ['#interventions/2026-Q4', { ...DEFAULT, view: 'interventions' }],
    ['#interventions/2026-Q4/INT-SOL', { ...DEFAULT, view: 'interventions', selectedInterventionId: 'INT-SOL' }],
  ] as [string, AppState][])('%s parses and round-trips', (hash, state) => {
    expect(parseHash(hash, ctx)).toEqual({ state, valid: true });
    expect(serializeHash(state)).toBe(hash);
  });

  it('splits on "/" only: the hyphen in the period ID is kept', () => {
    expect(parseHash('#projects/2026-Q4/GRID', ctx).state.periodId).toBe('2026-Q4');
  });

  it('IDs with hyphens survive (INT-GRID)', () => {
    expect(parseHash('#interventions/2026-Q4/INT-GRID', ctx).state.selectedInterventionId).toBe('INT-GRID');
  });
});

describe('missing or invalid hash → #overview/2026-Q4 (valid: false, so the hash is replaced)', () => {
  it.each([
    '',
    '#',
    '#overview',
    '#dashboard/2026-Q4',
    '#overview/2026-Q5',
    '#overview/2026Q4',
    '#overview/2026-Q4/SOL',
    '#projects/2026-Q4/sol',
    '#projects/2026-Q4/NOPE',
    '#projects/2026-Q4/',
    '#projects/2026-Q4/SOL/extra',
    '#interventions/2026-Q4/INT-NOPE',
    '#interventions/2026-Q2/INT-SOL',
    '#projects-SOL-2026-Q4',
    '#Overview/2026-Q4',
  ])('"%s"', (hash) => {
    expect(parseHash(hash, ctx)).toEqual({ state: DEFAULT, valid: false });
  });

  it('default state is overview for the latest period', () => {
    expect(defaultState(ctx)).toEqual(DEFAULT);
    expect(serializeHash(defaultState(ctx))).toBe('#overview/2026-Q4');
  });
});

describe('reducer', () => {
  it('navigates between views, keeping only the relevant selection', () => {
    let s = reducer(DEFAULT, { type: 'showProjects', projectId: 'SOL' });
    expect(s).toEqual({ ...DEFAULT, view: 'projects', selectedProjectId: 'SOL' });
    s = reducer(s, { type: 'showInterventions', interventionId: 'INT-SOL' });
    expect(s).toEqual({ ...DEFAULT, view: 'interventions', selectedInterventionId: 'INT-SOL' });
    s = reducer(s, { type: 'showProjects', projectId: 'SOL' });
    expect(serializeHash(s)).toBe('#projects/2026-Q4/SOL');
    s = reducer(s, { type: 'showOverview' });
    expect(s).toEqual(DEFAULT);
  });

  it('hero demo path: overview → SOL → INT-SOL → back to SOL (§7 cross-links)', () => {
    const steps = [
      reducer(DEFAULT, { type: 'showProjects', projectId: 'SOL' }),
    ];
    steps.push(reducer(steps[0]!, { type: 'showInterventions', interventionId: 'INT-SOL' }));
    steps.push(reducer(steps[1]!, { type: 'showProjects', projectId: 'SOL' }));
    expect(steps.map(serializeHash)).toEqual([
      '#projects/2026-Q4/SOL',
      '#interventions/2026-Q4/INT-SOL',
      '#projects/2026-Q4/SOL',
    ]);
  });

  it('changing period clears an intervention that does not exist in the new period', () => {
    const s = reducer({ ...DEFAULT, view: 'interventions', selectedInterventionId: 'INT-SOL' }, { type: 'setPeriod', periodId: '2026-Q2' });
    expect(s).toEqual({ ...DEFAULT, periodId: '2026-Q2', view: 'interventions' });
  });

  it('changing period keeps a project selection (projects exist in every period)', () => {
    const s = reducer({ ...DEFAULT, view: 'projects', selectedProjectId: 'GRID' }, { type: 'setPeriod', periodId: '2026-Q1' });
    expect(s.selectedProjectId).toBe('GRID');
    expect(s.periodId).toBe('2026-Q1');
  });

  it('changing period keeps the intervention when it exists in that period', () => {
    const start = { ...DEFAULT, periodId: '2026-Q2' as const, view: 'interventions' as const };
    const s = reducer(start, { type: 'setPeriod', periodId: '2026-Q4' });
    expect(s).toEqual({ ...start, periodId: '2026-Q4' });
  });

  it('unknown period, project or intervention leaves the state unchanged', () => {
    expect(reducer(DEFAULT, { type: 'setPeriod', periodId: '2030-Q1' })).toBe(DEFAULT);
    expect(reducer(DEFAULT, { type: 'showProjects', projectId: 'NOPE' })).toBe(DEFAULT);
    const q2 = { ...DEFAULT, periodId: '2026-Q2' as const };
    expect(reducer(q2, { type: 'showInterventions', interventionId: 'INT-SOL' })).toBe(q2);
  });

  it('replace takes a parsed hash state as-is', () => {
    const parsed = parseHash('#projects/2026-Q4/BIO', ctx).state;
    expect(reducer(DEFAULT, { type: 'replace', state: parsed })).toBe(parsed);
  });
});

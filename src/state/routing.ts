// URL hash routing and app state rules (Architecture §7). Pure: no React, no window.
// Hash form: #<view>/<period>[/<id>], split on "/" only (period IDs contain "-").
import type { IndexedSeed } from '../domain/loadSeed';
import type { PeriodId } from '../domain/types';

export const VIEWS = ['overview', 'projects', 'interventions'] as const;
export type View = (typeof VIEWS)[number];

/** The single app state (§7). */
export interface AppState {
  periodId: PeriodId;
  view: View;
  selectedProjectId: string | null;
  selectedInterventionId: string | null;
}

/** What the router needs to know about the data to judge a hash valid. */
export interface RouteContext {
  periodIds: readonly PeriodId[];
  defaultPeriodId: PeriodId;
  projectIds: ReadonlySet<string>;
  /** Intervention IDs that exist in each period. */
  interventionIdsByPeriod: ReadonlyMap<PeriodId, ReadonlySet<string>>;
}

export function routeContextFrom(seed: IndexedSeed): RouteContext {
  const periodIds = seed.periods.map((p) => p.id);
  const last = periodIds[periodIds.length - 1];
  if (!last) throw new Error('Seed has no periods');
  return {
    periodIds,
    defaultPeriodId: last,
    projectIds: new Set(seed.projects.map((p) => p.id)),
    interventionIdsByPeriod: new Map(
      periodIds.map((id) => [id, new Set((seed.interventionsByPeriod.get(id) ?? []).map((i) => i.id))]),
    ),
  };
}

export function defaultState(ctx: RouteContext): AppState {
  return { periodId: ctx.defaultPeriodId, view: 'overview', selectedProjectId: null, selectedInterventionId: null };
}

// ---------- Hash ----------

export function serializeHash(state: AppState): string {
  const id =
    state.view === 'projects' ? state.selectedProjectId : state.view === 'interventions' ? state.selectedInterventionId : null;
  return `#${state.view}/${state.periodId}${id ? `/${id}` : ''}`;
}

export interface ParsedHash {
  state: AppState;
  /** False when the hash was missing or invalid and `state` is the default (§7: replace the hash). */
  valid: boolean;
}

/**
 * Parses `#<view>/<period>[/<id>]`. Anything unknown (view, period, ID, extra segments, an ID
 * on the overview, an intervention outside its period) falls back to the default state.
 * IDs are case-sensitive as seeded.
 */
export function parseHash(hash: string, ctx: RouteContext): ParsedHash {
  const fallback = { state: defaultState(ctx), valid: false };
  const parts = hash.replace(/^#/, '').split('/');
  if (parts.length < 2 || parts.length > 3) return fallback;
  const [view, periodId, id] = parts as [string, string, string | undefined];
  if (!isView(view) || !ctx.periodIds.includes(periodId as PeriodId)) return fallback;
  const period = periodId as PeriodId;
  if (id === '') return fallback;

  if (view === 'overview') {
    return id === undefined
      ? { state: { ...defaultState(ctx), periodId: period }, valid: true }
      : fallback;
  }
  if (view === 'projects') {
    if (id !== undefined && !ctx.projectIds.has(id)) return fallback;
    return {
      state: { periodId: period, view, selectedProjectId: id ?? null, selectedInterventionId: null },
      valid: true,
    };
  }
  if (id !== undefined && !ctx.interventionIdsByPeriod.get(period)?.has(id)) return fallback;
  return {
    state: { periodId: period, view, selectedProjectId: null, selectedInterventionId: id ?? null },
    valid: true,
  };
}

function isView(value: string): value is View {
  return (VIEWS as readonly string[]).includes(value);
}

// ---------- Reducer ----------

export type AppAction =
  | { type: 'setPeriod'; periodId: PeriodId }
  | { type: 'showOverview' }
  | { type: 'showProjects'; projectId?: string | null }
  | { type: 'showInterventions'; interventionId?: string | null }
  /** Replace the whole state, e.g. from a hash change. */
  | { type: 'replace'; state: AppState };

/** Builds the reducer for one data context; unknown periods or IDs leave the state unchanged. */
export function createReducer(ctx: RouteContext) {
  return function reducer(state: AppState, action: AppAction): AppState {
    switch (action.type) {
      case 'setPeriod': {
        if (!ctx.periodIds.includes(action.periodId)) return state;
        // §7: clear selections that do not exist in the new period.
        const interventions = ctx.interventionIdsByPeriod.get(action.periodId);
        return {
          ...state,
          periodId: action.periodId,
          selectedProjectId:
            state.selectedProjectId && ctx.projectIds.has(state.selectedProjectId) ? state.selectedProjectId : null,
          selectedInterventionId:
            state.selectedInterventionId && interventions?.has(state.selectedInterventionId)
              ? state.selectedInterventionId
              : null,
        };
      }
      case 'showOverview':
        return { ...state, view: 'overview', selectedProjectId: null, selectedInterventionId: null };
      case 'showProjects': {
        const id = action.projectId ?? null;
        if (id !== null && !ctx.projectIds.has(id)) return state;
        return { ...state, view: 'projects', selectedProjectId: id, selectedInterventionId: null };
      }
      case 'showInterventions': {
        const id = action.interventionId ?? null;
        if (id !== null && !ctx.interventionIdsByPeriod.get(state.periodId)?.has(id)) return state;
        return { ...state, view: 'interventions', selectedProjectId: null, selectedInterventionId: id };
      }
      case 'replace':
        return action.state;
    }
  };
}

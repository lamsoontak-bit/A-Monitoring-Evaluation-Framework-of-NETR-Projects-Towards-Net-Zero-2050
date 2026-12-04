// App state context (Architecture §7): one reducer, mirrored in the URL hash.
import { createContext, useContext, useMemo, useReducer, type Dispatch, type ReactNode } from 'react';
import { getBundledSeed } from '../domain/bundledSeed';
import type { IndexedSeed } from '../domain/loadSeed';
import { createReducer, parseHash, routeContextFrom, type AppAction, type AppState } from './routing';
import { useHashSync } from './useHashSync';

interface AppStateValue {
  state: AppState;
  dispatch: Dispatch<AppAction>;
  seed: IndexedSeed;
}

const AppStateContext = createContext<AppStateValue | null>(null);

export function AppStateProvider({ children, seed = getBundledSeed() }: { children: ReactNode; seed?: IndexedSeed }) {
  const ctx = useMemo(() => routeContextFrom(seed), [seed]);
  const reducer = useMemo(() => createReducer(ctx), [ctx]);
  const [state, dispatch] = useReducer(reducer, undefined, () => parseHash(window.location.hash, ctx).state);
  useHashSync(state, dispatch, ctx);
  const value = useMemo(() => ({ state, dispatch, seed }), [state, seed]);
  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateValue {
  const value = useContext(AppStateContext);
  if (!value) throw new Error('useAppState must be used inside <AppStateProvider>');
  return value;
}

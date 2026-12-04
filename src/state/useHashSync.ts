// Keeps the URL hash and the app state in step (Architecture §7).
// - Invalid or missing hash on load: replaced (no history entry) with the canonical hash.
// - User navigation (state change): pushed, so Back/Forward work.
// - Back/Forward or a pasted link (hashchange): parsed into state.
import { useEffect, type Dispatch } from 'react';
import { parseHash, serializeHash, type AppAction, type AppState, type RouteContext } from './routing';

export function useHashSync(state: AppState, dispatch: Dispatch<AppAction>, ctx: RouteContext): void {
  // State → hash.
  useEffect(() => {
    const target = serializeHash(state);
    if (window.location.hash === target) return;
    const parsed = parseHash(window.location.hash, ctx);
    const url = `${window.location.pathname}${window.location.search}${target}`;
    if (!parsed.valid) window.history.replaceState(null, '', url);
    else window.history.pushState(null, '', url);
  }, [state, ctx]);

  // Hash → state.
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHash(window.location.hash, ctx);
      dispatch({ type: 'replace', state: parsed.state });
      if (!parsed.valid) {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${serializeHash(parsed.state)}`);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [ctx, dispatch]);
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { call } from './api.js';

const POLL_MS = 2500;

// Keeps a shared game state fresh: polls while the tab is visible and accepts pushed states.
export function useSyncedState(fetcher, { enabled = true } = {}) {
  const [state, setState] = useState(null);
  const [error, setError] = useState(null);
  const versionRef = useRef(-1);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const accept = useCallback((next) => {
    if (!next) return;
    // Admin views may carry extra fields: always accept when version is newer or equal.
    if (next.version >= versionRef.current) {
      versionRef.current = next.version;
      setState(next);
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      accept(await fetcherRef.current());
      setError(null);
    } catch (e) {
      if (e.state) accept(e.state);
      setError(e.message);
    }
  }, [accept]);

  useEffect(() => {
    if (!enabled) return undefined;
    let timer;
    let stopped = false;
    const tick = async () => {
      if (!document.hidden) await refresh();
      if (!stopped) timer = setTimeout(tick, POLL_MS);
    };
    tick();
    const onVis = () => !document.hidden && refresh();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [enabled, refresh]);

  const reset = useCallback(() => {
    versionRef.current = -1;
  }, []);

  return { state, error, accept, refresh, reset };
}

export function useGame(clientId) {
  return useSyncedState(() => call('state', { clientId }));
}

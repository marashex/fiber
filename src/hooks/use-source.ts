import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { type CampusNow, campusNow } from '@/lib/time';

/** A loader from src/sources: it always answers, with live data or with its fallback. */
type Loader<T> = (now: CampusNow, options: { force?: boolean }) => Promise<T>;

/**
 * Hours from a source that is fetched. Loads on open, when the campus date rolls over, and
 * when the app comes back to the front. `refresh` is for pull-to-refresh. `result` is null
 * until the first answer arrives.
 *
 * Pass a loader that never changes, like an import from src/sources.
 */
export function useSource<T>(loader: Loader<T>, campusDate: string) {
  const [result, setResult] = useState<T | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(
    async (force: boolean) => {
      const next = await loader(campusNow(), { force });
      if (mounted.current) setResult(next);
    },
    [loader]
  );

  useEffect(() => {
    void load(false);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void load(false);
    });
    return () => subscription.remove();
  }, [campusDate, load]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load(true);
    if (mounted.current) setRefreshing(false);
  }, [load]);

  return { result, refreshing, refresh };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { type CampusNow, campusNow } from '@/lib/time';
import { type BabsonResult, loadBabson } from '@/sources/babson';

const TICK_MS = 30_000;

/** The campus clock, kept current while the app is open and whenever it comes back to the front. */
export function useCampusNow(): CampusNow {
  const [now, setNow] = useState(() => campusNow());

  useEffect(() => {
    const tick = () =>
      setNow((previous) => {
        const next = campusNow();
        return next.date === previous.date && next.minutes === previous.minutes ? previous : next;
      });
    const timer = setInterval(tick, TICK_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  return now;
}

/**
 * Babson's hours. Loads on open, when the campus date rolls over, and when the app comes
 * back to the front. `refresh` is for pull-to-refresh. `result` is null until the first
 * answer arrives, which is either live data or the bundled usual hours.
 */
export function useBabson(campusDate: string) {
  const [result, setResult] = useState<BabsonResult | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async (force: boolean) => {
    const next = await loadBabson(campusNow(), { force });
    if (mounted.current) setResult(next);
  }, []);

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

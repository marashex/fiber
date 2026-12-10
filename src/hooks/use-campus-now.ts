import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { type CampusNow, campusNow } from '@/lib/time';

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

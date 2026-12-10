import { useSyncExternalStore } from 'react';

import { metersBetween, type Spot } from '@/lib/geo';

import { getLocation, type LocationState, subscribe } from './store';

/** Where the phone is, or why we do not know. Shared by every screen that uses it. */
export function useLocation(): LocationState {
  return useSyncExternalStore(subscribe, getLocation, getLocation);
}

/**
 * How far a spot is from the phone, in meters. The answer is undefined whenever there is
 * nothing honest to say: location is off, the fix is rough, or the spot has no point.
 */
export function useDistance(): (spot: Spot | undefined) => number | undefined {
  const location = useLocation();
  const here = location.status === 'on' ? location.point : undefined;
  return (spot) => (here && spot?.point ? metersBetween(here, spot.point) : undefined);
}

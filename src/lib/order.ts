/**
 * Which order a list of places goes in, and which ones it shows.
 *
 * Pure functions only. No React Native imports, so this runs in plain Jest.
 */

/** What the list needs to know about a group of places (a building) to put it in order. */
export type Orderable = {
  name: string;
  /** True when anything in it is open right now. */
  open: boolean;
  /** How far it is from the phone, when we know. */
  meters?: number;
  /** A steady place in line, for when nothing else decides it. */
  rank: number;
};

/** From further than this, which building is nearest is noise. About five miles. */
export const NEARBY_METERS = 8_000;

const bySteadyOrder = (a: Orderable, b: Orderable) =>
  a.rank - b.rank || a.name.localeCompare(b.name);

const byDistance = (a: Orderable, b: Orderable) =>
  (a.meters ?? Infinity) - (b.meters ?? Infinity);

/** True when the phone is close enough to campus for nearest-first to mean anything. */
export function isNearby(list: readonly Orderable[]): boolean {
  return list.some((item) => item.meters != null && item.meters < NEARBY_METERS);
}

/**
 * Put groups in order.
 *
 * The usual order: open first, then the nearest when you are on or near campus, then the
 * steady order. With `nearest`, distance comes first and open or closed only breaks ties.
 * Nearest-first needs distances to mean something, so without them it is the usual order.
 */
export function orderGroups<T extends Orderable>(
  list: readonly T[],
  options: { nearest?: boolean } = {}
): T[] {
  const nearby = isNearby(list);
  if (options.nearest && nearby) {
    return [...list].sort(
      (a, b) =>
        byDistance(a, b) || (a.open === b.open ? 0 : a.open ? -1 : 1) || bySteadyOrder(a, b)
    );
  }
  return [...list].sort((a, b) => {
    if (a.open !== b.open) return a.open ? -1 : 1;
    if (nearby) {
      const distance = byDistance(a, b);
      if (distance !== 0 && Number.isFinite(distance)) return distance;
      if (a.meters != null && b.meters == null) return -1;
      if (a.meters == null && b.meters != null) return 1;
    }
    return bySteadyOrder(a, b);
  });
}

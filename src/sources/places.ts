/**
 * Where the buildings are.
 *
 * The points live in data/places.json and come from OpenStreetMap. Each one is the middle of
 * a building's outline, which is close enough to say "0.3 mi" and not close enough to find
 * the door.
 */

import raw from '../../data/places.json';
import type { Spot } from '../lib/geo';

type RawSpot = {
  id: string;
  name: string;
  campus: string;
  lat: number;
  lon: number;
  /** The same building as Babson's Dine On Campus feed names it. */
  dineOnCampus?: { id: string; name: string };
};

const rawSpots = raw.spots as RawSpot[];

const toSpot = (entry: RawSpot): Spot => ({
  id: entry.id,
  name: entry.name,
  point: { lat: entry.lat, lon: entry.lon },
});

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** A spot by its id in data/places.json. */
export function spot(id: string): Spot | undefined {
  const entry = rawSpots.find((candidate) => candidate.id === id);
  return entry && toSpot(entry);
}

/**
 * The spot for a building in Babson's dining feed, matched by the feed's id or name.
 * A building we have no point for keeps the feed's name, so it still shows up, with no distance.
 */
export function babsonSpot(building: {
  id?: string | null;
  name?: string | null;
}): Spot | undefined {
  const { id, name } = building;
  const entry = rawSpots.find(
    (candidate) =>
      candidate.dineOnCampus != null &&
      ((id != null && candidate.dineOnCampus.id === id) ||
        (name != null && same(candidate.dineOnCampus.name, name)))
  );
  if (entry) return toSpot(entry);
  return name ? { id: `babson:${name.trim().toLowerCase()}`, name: name.trim() } : undefined;
}

/** A steady order for spots when nothing better decides it: the order of the data file. */
export function spotRank(id: string): number {
  const index = rawSpots.findIndex((candidate) => candidate.id === id);
  return index === -1 ? rawSpots.length : index;
}

/**
 * Where things are, and how far away.
 *
 * Pure functions only. No React Native imports, so this runs in plain Jest.
 */

export type Point = { lat: number; lon: number };

/** The building or campus a place is in, with a map point when we have one. */
export type Spot = {
  id: string;
  /** What to print for where it is: "Campus Center", "Reynolds Campus Center". */
  name: string;
  point?: Point;
};

const EARTH_RADIUS_METERS = 6_371_008.8;
const FEET_PER_METER = 3.28084;
const FEET_PER_MILE = 5280;

/**
 * Closer than this counts as being there. A phone indoors is rarely surer of itself than
 * this, and the point we measure to is the middle of a building, not its door.
 */
export const HERE_FEET = 150;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Straight-line distance over the ground, in meters. Not a walking route. */
export function metersBetween(a: Point, b: Point): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLon = toRadians(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

const withCommas = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** "here", "400 ft", "0.3 mi", "12 mi". Feet and miles, because this is a US campus. */
export function formatDistance(meters: number): string {
  const feet = meters * FEET_PER_METER;
  if (feet < HERE_FEET) return 'here';
  const miles = feet / FEET_PER_MILE;
  if (miles < 0.095) return `${Math.round(feet / 50) * 50} ft`;
  if (miles < 9.95) return `${miles.toFixed(1)} mi`;
  return `${withCommas(Math.round(miles))} mi`;
}

/** Where a place is, as one line: "Campus Center", "Campus Center, 0.2 mi away". */
export function whereLine(name: string, meters?: number): string {
  if (meters == null) return name;
  const distance = formatDistance(meters);
  return distance === 'here' ? `${name}, right here` : `${name}, ${distance} away`;
}

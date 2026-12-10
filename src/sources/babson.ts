/**
 * Babson dining hours.
 *
 * Live: the JSON that Babson's Dine On Campus site loads for its own hours page. It is not a
 * documented API, so it can change or refuse us at any time. When it does, the app falls back
 * to data/babson-dining.json (usual hours, captured by hand) and says so on screen.
 *
 * Be a polite guest: one small request per week of data, cached, and never in a tight loop.
 * If Babson Dining or Dine On Campus ever says no, the fix is to ask them for a proper feed.
 */

import snapshot from '../../data/babson-dining.json';
import type { Day, Place, Span } from '../lib/hours';
import { addDays, type CampusNow, parseClock, WEEKDAY_KEYS, weekdayOf } from '../lib/time';
import { babsonSpot } from './places';

const API = 'https://apiv4.dineoncampus.com';
const SITE_ID = '5755b9bc90975be6911bdde5';
const TIMEOUT_MS = 8_000;
/** Hours rarely change mid-day. Reuse a good answer for this long. */
const FRESH_MS = 15 * 60_000;
/** Pull-to-refresh can ask again sooner, but not faster than this. */
const MIN_REFETCH_MS = 30_000;

// ---------- The response shape, as far as we rely on it ----------

export type ApiHours = {
  start_hour: number;
  start_minutes: number;
  end_hour: number;
  end_minutes: number;
  always_open?: boolean;
};

export type ApiDay = {
  date: string;
  closed?: boolean;
  always_open?: boolean;
  hours?: ApiHours[];
};

export type ApiLocation = {
  id: string;
  name: string;
  type?: string;
  active?: boolean;
  is_building?: boolean;
  /** Which building entry this place sits in. Buildings come in the same list. */
  building_id?: string | null;
  week?: ApiDay[];
};

export type ApiWeek = { theLocations?: ApiLocation[] };

// ---------- Parsing ----------

const ALL_DAY: Span = { start: 0, end: 1440 };

function spansFromApiDay(day: ApiDay): Span[] {
  if (day.closed) return [];
  if (day.always_open) return [ALL_DAY];
  return (day.hours ?? []).flatMap((hours) => {
    if (hours.always_open) return [ALL_DAY];
    const start = hours.start_hour * 60 + hours.start_minutes;
    const end = hours.end_hour * 60 + hours.end_minutes;
    if (![start, end].every(Number.isFinite)) return [];
    // An end at or before the start means it closes after midnight (11:00 to 02:00).
    return [{ start, end: end <= start ? end + 1440 : end }];
  });
}

const isBuilding = (location: ApiLocation) => location.type === 'building' || location.is_building;

/**
 * Turn one or more weekly responses into places. Buildings are containers, not places to eat,
 * so they are not listed. They only say where each place is.
 */
export function placesFromApi(weeks: ApiWeek[]): Place[] {
  const buildingNames = new Map<string, string>();
  for (const week of weeks) {
    for (const location of week.theLocations ?? []) {
      if (location?.id && location.name && isBuilding(location)) {
        buildingNames.set(location.id, location.name);
      }
    }
  }

  const byId = new Map<string, Place>();
  for (const week of weeks) {
    for (const location of week.theLocations ?? []) {
      if (!location?.id || !location.name) continue;
      if (isBuilding(location) || location.active === false) continue;
      const buildingId = location.building_id ?? undefined;
      const place = byId.get(location.id) ?? {
        id: location.id,
        name: location.name,
        campus: 'babson' as const,
        spot: buildingId
          ? babsonSpot({ id: buildingId, name: buildingNames.get(buildingId) })
          : undefined,
        days: [] as Day[],
      };
      for (const day of location.week ?? []) {
        const date = String(day.date ?? '').slice(0, 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || place.days.some((known) => known.date === date)) {
          continue;
        }
        place.days.push({ date, spans: spansFromApiDay(day) });
      }
      byId.set(location.id, place);
    }
  }
  return [...byId.values()];
}

type SnapshotPeriod = { start: string; end: string };
type SnapshotLocation = {
  id: string;
  name: string;
  /** The building, as the feed named it when the snapshot was taken. */
  building?: string;
  hours: Record<(typeof WEEKDAY_KEYS)[number], SnapshotPeriod[]>;
};

/** The same places from the bundled usual hours, laid out around today. */
export function placesFromSnapshot(now: CampusNow): Place[] {
  return (snapshot.locations as SnapshotLocation[]).map((location) => {
    const days: Day[] = [];
    for (let offset = -1; offset <= 7; offset++) {
      const date = addDays(now.date, offset);
      const periods = location.hours[WEEKDAY_KEYS[weekdayOf(date)]] ?? [];
      days.push({
        date,
        spans: periods.map((period) => {
          const start = parseClock(period.start);
          const end = parseClock(period.end);
          return { start, end: end <= start ? end + 1440 : end };
        }),
      });
    }
    return {
      id: location.id,
      name: location.name,
      campus: 'babson' as const,
      spot: location.building ? babsonSpot({ name: location.building }) : undefined,
      days,
    };
  });
}

// ---------- Loading ----------

export type BabsonResult = {
  places: Place[];
  /** "live" came from Dine On Campus just now or recently. "usual" is the bundled fallback. */
  source: 'live' | 'usual';
  /** Epoch ms when this data was fetched. Missing for the fallback. */
  loadedAt?: number;
};

/** The site sends a random visitor id with every request, and answers oddly without one. */
const visitorId = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
  const random = Math.floor(Math.random() * 16);
  return (char === 'x' ? random : (random % 4) + 8).toString(16);
});

async function fetchWeek(date: string): Promise<ApiWeek> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(
      `${API}/locations/weekly_schedule?site_id=${SITE_ID}&date=${date}&locale=en`,
      {
        headers: { Accept: 'application/json', 'X-Visitor-Id': visitorId },
        signal: controller.signal,
      }
    );
    if (!response.ok) throw new Error(`Dine On Campus answered ${response.status}`);
    const body = (await response.json()) as ApiWeek;
    if (!Array.isArray(body?.theLocations))
      throw new Error('Dine On Campus sent an unexpected shape');
    return body;
  } finally {
    clearTimeout(timer);
  }
}

/** The response covers Sunday to Saturday. Ask for the neighbor week only at the edges. */
function datesToFetch(now: CampusNow): string[] {
  const dates = [now.date];
  if (now.weekday === 6) dates.push(addDays(now.date, 1)); // Saturday: tomorrow is next week
  if (now.weekday === 0) dates.push(addDays(now.date, -1)); // Sunday: last night was last week
  return dates;
}

let cache: { date: string; at: number; places: Place[] } | null = null;

export async function loadBabson(
  now: CampusNow,
  options: { force?: boolean } = {}
): Promise<BabsonResult> {
  const age = cache ? Date.now() - cache.at : Infinity;
  const sameDay = cache?.date === now.date;
  if (cache && sameDay && age < (options.force ? MIN_REFETCH_MS : FRESH_MS)) {
    return { places: cache.places, source: 'live', loadedAt: cache.at };
  }
  try {
    const weeks = await Promise.all(datesToFetch(now).map(fetchWeek));
    const places = placesFromApi(weeks);
    if (places.length === 0) throw new Error('Dine On Campus listed no locations');
    cache = { date: now.date, at: Date.now(), places };
    return { places, source: 'live', loadedAt: cache.at };
  } catch {
    // Keep showing the last good live answer from today if we have one.
    if (cache && sameDay) return { places: cache.places, source: 'live', loadedAt: cache.at };
    return { places: placesFromSnapshot(now), source: 'usual' };
  }
}

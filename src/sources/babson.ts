/**
 * Babson dining hours.
 *
 * The website shows the usual hours saved in data/babson-dining.json, and says so on screen.
 * Dine On Campus does not let other websites read its schedule, so a browser cannot load it
 * live. Do not work around that. The fix is to ask Babson Dining for a feed a website may read.
 *
 * placesFromApi still reads Dine On Campus's weekly response, for recapturing the saved hours
 * by hand and for the day there is a feed.
 */

import snapshot from '../../data/babson-dining.json';
import type { Day, Place, Span } from '../lib/hours';
import { addDays, type CampusNow, parseClock, WEEKDAY_KEYS, weekdayOf } from '../lib/time';
import { babsonSpot } from './places';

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

// ---------- What the website shows ----------

export type BabsonResult = {
  places: Place[];
  /** Always the saved usual hours. A website cannot read Dine On Campus live. */
  source: 'usual';
  /** The date the usual hours were captured, YYYY-MM-DD. */
  savedOn: string;
};

/** Babson's places with the saved usual hours, laid out around today. */
export function babsonUsual(now: CampusNow): BabsonResult {
  return { places: placesFromSnapshot(now), source: 'usual', savedOn: snapshot.captured };
}

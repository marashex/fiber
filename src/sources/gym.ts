/**
 * Gym hours. For now that is Babson's LGRAC, which Olin students can use with an Olin ID.
 *
 * There is no feed. RecFit posts two schedules, school year and break, and the dates between
 * them come from Babson's academic calendar. Both live in data/gym.json. Read its notes before
 * trusting it, and edit it when either source changes. For one-off days (holidays, graduation
 * weekend), add an entry to its "overrides" list:
 *
 *   { "date": "2026-12-25", "closed": true, "note": "Christmas" }
 *   { "date": "2027-01-18", "hours": [{ "start": "08:00", "end": "13:00" }], "note": "MLK Day" }
 *
 * Days outside every season have no hours, which the screen shows as unknown, not closed.
 */

import raw from '../../data/gym.json';
import type { Day, Place, Span } from '../lib/hours';
import { addDays, type CampusNow, parseClock, WEEKDAY_KEYS, weekdayOf } from '../lib/time';
import { spot } from './places';

export type RawHours = { start: string; end: string };
export type RawWeekly = Record<(typeof WEEKDAY_KEYS)[number], RawHours[]>;
export type RawSeason = { from: string; to: string; schedule: string; name: string };
export type RawOverride = { date: string; closed?: boolean; hours?: RawHours[]; note?: string };
export type RawGym = {
  schedules: Record<string, RawWeekly>;
  seasons: RawSeason[];
  overrides: RawOverride[];
};

const gym = raw as RawGym;

/** The season a date falls in. Dates are YYYY-MM-DD, so they compare as text. */
export function seasonOn(date: string, source: RawGym = gym): RawSeason | undefined {
  return source.seasons.find((season) => season.from <= date && date <= season.to);
}

/**
 * The hours for one date. An override for that date wins. Undefined when the date is in no
 * season and has no override, because then we do not know.
 */
export function hoursOn(date: string, source: RawGym = gym): RawHours[] | undefined {
  const override = source.overrides.find((entry) => entry.date === date);
  if (override) return override.closed ? [] : (override.hours ?? []);
  const season = seasonOn(date, source);
  const weekly = season && source.schedules[season.schedule];
  if (!weekly) return undefined;
  return weekly[WEEKDAY_KEYS[weekdayOf(date)]] ?? [];
}

function toSpan(hours: RawHours): Span {
  const start = parseClock(hours.start);
  const end = parseClock(hours.end);
  return { start, end: end <= start ? end + 1440 : end };
}

/** Yesterday through a week out. Days we know nothing about are left out. */
export function lgrac(now: CampusNow, source: RawGym = gym): Place {
  const days: Day[] = [];
  for (let offset = -1; offset <= 7; offset++) {
    const date = addDays(now.date, offset);
    const hours = hoursOn(date, source);
    if (hours) days.push({ date, spans: hours.map(toSpan) });
  }
  return {
    id: 'babson-lgrac',
    name: raw.location,
    campus: 'babson',
    spot: spot(raw.spot),
    days,
  };
}

export const lgracFullName = raw.fullName;

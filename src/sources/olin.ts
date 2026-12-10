/**
 * Olin Dining Hall hours.
 *
 * There is no feed for these. They come from the sign posted in the dining hall and live in
 * data/olin-dining.json. Edit that file when the sign changes. For one-off days (breaks,
 * holidays, snow), add an entry to its "overrides" list:
 *
 *   { "date": "2026-12-24", "closed": true, "note": "winter break" }
 *   { "date": "2027-01-18", "periods": [{ "meal": "Brunch", "start": "10:30", "end": "14:00" }] }
 */

import raw from '../../data/olin-dining.json';
import type { Day, Place, Span } from '../lib/hours';
import { addDays, type CampusNow, parseClock, WEEKDAY_KEYS, weekdayOf } from '../lib/time';
import { spot } from './places';

export type RawPeriod = { meal: string; start: string; end: string };
export type RawOverride = { date: string; closed?: boolean; periods?: RawPeriod[]; note?: string };
export type RawWeekly = Record<(typeof WEEKDAY_KEYS)[number], RawPeriod[]>;

const weekly = raw.hours as RawWeekly;
const overrides = raw.overrides as RawOverride[];

function toSpan(period: RawPeriod): Span {
  const start = parseClock(period.start);
  const end = parseClock(period.end);
  return { label: period.meal.toLowerCase(), start, end: end <= start ? end + 1440 : end };
}

/** The meal periods for one date. An override for that date replaces the usual weekday hours. */
export function periodsOn(
  date: string,
  source: { weekly: RawWeekly; overrides: RawOverride[] } = { weekly, overrides }
): RawPeriod[] {
  const override = source.overrides.find((entry) => entry.date === date);
  if (override) return override.closed ? [] : (override.periods ?? []);
  return source.weekly[WEEKDAY_KEYS[weekdayOf(date)]] ?? [];
}

/** Yesterday through a week out, which is enough to always find the next meal. */
export function olinDiningHall(now: CampusNow): Place {
  const days: Day[] = [];
  for (let offset = -1; offset <= 7; offset++) {
    const date = addDays(now.date, offset);
    days.push({ date, spans: periodsOn(date).map(toSpan) });
  }
  return {
    id: 'olin-dining-hall',
    name: raw.location,
    campus: 'olin',
    spot: spot('olin-campus-center'),
    days,
  };
}

/**
 * Library hours.
 *
 * Olin Library: keycard access around the clock, per library.olin.edu. One static line.
 *
 * Babson's Horn Library: live from the JSON feed behind Babson's LibCal hours page. LibCal is
 * built to be embedded on other sites, so this is a normal use of it, but it can still change
 * or fail. When it does, the app falls back to data/horn-library.json (the published calendar,
 * saved by hand) and says so on screen.
 */

import snapshot from '../../data/horn-library.json';
import type { Day, Place, Span } from '../lib/hours';
import { addDays, type CampusNow } from '../lib/time';
import { spot } from './places';

const FEED =
  'https://babson.libcal.com/widget/hours/grid?iid=4772&format=json&weeks=4&systemTime=0';
/** Horn Library's id in Babson's LibCal. The feed also lists the research help desk. */
const HORN_LID = 10703;
const TIMEOUT_MS = 8_000;
/** Library hours are set weeks ahead. Reuse a good answer for this long. */
const FRESH_MS = 30 * 60_000;
/** Pull-to-refresh can ask again sooner, but not faster than this. */
const MIN_REFETCH_MS = 30_000;

// ---------- The feed's shape, as far as we rely on it ----------

export type LibCalHours = { from?: string; to?: string };
export type LibCalDay = {
  date?: string;
  times?: { status?: string; hours?: LibCalHours[] };
};
export type LibCalLocation = {
  lid?: number;
  name?: string;
  category?: string;
  /** One object per week, keyed by weekday name. */
  weeks?: Record<string, LibCalDay>[];
};
export type LibCalGrid = { locations?: LibCalLocation[] };

// ---------- Parsing ----------

const ALL_DAY: Span = { start: 0, end: 1440 };

/** "7:30am" to 450, "12am" to 0, "12pm" to 720. Undefined when it is not a clock time. */
export function parseLibCalClock(text: string | undefined): number | undefined {
  const match = /^\s*(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\.?\s*$/i.exec(text ?? '');
  if (!match) return undefined;
  const hour = Number(match[1]);
  const minute = Number(match[2] ?? 0);
  if (hour < 1 || hour > 12 || minute > 59) return undefined;
  return (hour % 12) * 60 + minute + (match[3].toLowerCase() === 'p' ? 720 : 0);
}

/**
 * One day's entry as spans. Undefined means the feed did not give hours for that day
 * (not set, by appointment, a free-text note), which is not the same as closed.
 */
function spansFor(
  status: string | undefined,
  hours: LibCalHours[] | undefined
): Span[] | undefined {
  const kind = (status ?? '').toLowerCase();
  if (kind === 'closed') return [];
  if (kind === '24hours') return [ALL_DAY];
  if (kind !== 'open' || !hours?.length) return undefined;
  const spans: Span[] = [];
  for (const entry of hours) {
    const start = parseLibCalClock(entry.from);
    const end = parseLibCalClock(entry.to);
    if (start == null || end == null) return undefined;
    // An end at or before the start means it closes the next day (10am to 2am, 2am to 2am).
    spans.push({ start, end: end <= start ? end + 1440 : end });
  }
  return spans.sort((a, b) => a.start - b.start);
}

/**
 * During finals the library stays open around the clock, and enters that as a chain of days:
 * "2am to 2am", then "2am to 12am", then "24 hours", then "12am to 2am", then "2am to 2am"
 * again. Read literally, "12am to 2am" is two hours and then a full day shut, which is not
 * what the chain means. A closing time written after a midnight opening has no way to say
 * "tomorrow".
 *
 * So: when a day's only hours start at midnight and end early in the morning, and the next
 * day opens at exactly that time, the day runs through to that time the next morning.
 */
export function joinMidnightChains(days: Day[]): Day[] {
  const byDate = new Map(days.map((day) => [day.date, day]));
  return days.map((day) => {
    if (day.spans.length !== 1) return day;
    const [only] = day.spans;
    if (only.start !== 0 || only.end > 6 * 60) return day;
    const tomorrow = byDate.get(addDays(day.date, 1));
    if (!tomorrow?.spans.some((span) => span.start === only.end)) return day;
    return { date: day.date, spans: [{ ...only, end: only.end + 1440 }] };
  });
}

const byDate = (a: Day, b: Day) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
const isDate = (text: string) => /^\d{4}-\d{2}-\d{2}$/.test(text);

/** A location from the live feed, as days. Days the feed gives no hours for are left out. */
export function daysFromLibCal(location: LibCalLocation): Day[] {
  const days = new Map<string, Day>();
  for (const week of location.weeks ?? []) {
    for (const entry of Object.values(week ?? {})) {
      const date = String(entry?.date ?? '').slice(0, 10);
      if (!isDate(date) || days.has(date)) continue;
      const spans = spansFor(entry.times?.status, entry.times?.hours);
      if (spans) days.set(date, { date, spans });
    }
  }
  return joinMidnightChains([...days.values()].sort(byDate));
}

/** The saved calendar, as days. Entries look like "7:30am-2am", "closed" or "24hours". */
export function daysFromSaved(hours: Record<string, string>): Day[] {
  const days: Day[] = [];
  for (const [date, text] of Object.entries(hours)) {
    if (!isDate(date)) continue;
    const isHours = text.includes('-');
    const spans = spansFor(
      isHours ? 'open' : text,
      isHours
        ? text.split(',').map((range) => {
            const [from, to] = range.split('-');
            return { from, to };
          })
        : undefined
    );
    if (spans) days.push({ date, spans });
  }
  return joinMidnightChains(days.sort(byDate));
}

/** Pick Horn Library out of the feed. */
export function hornFromLibCal(grid: LibCalGrid): Day[] {
  const locations = grid.locations ?? [];
  const horn =
    locations.find((location) => location.lid === HORN_LID) ??
    locations.find((location) => location.category === 'library');
  return horn ? daysFromLibCal(horn) : [];
}

const savedDays = daysFromSaved(snapshot.hours as Record<string, string>);

function hornPlace(days: Day[]): Place {
  return {
    id: 'horn-library',
    name: snapshot.location,
    campus: 'babson',
    spot: spot('babson-horn-library'),
    days,
  };
}

/** Horn Library from the saved calendar only. */
export function hornFromSaved(): Place {
  return hornPlace(savedDays);
}

/** The Olin Library never closes to a keycard, so every day is a full day. */
export function olinLibrary(now: CampusNow): Place {
  const days: Day[] = [];
  for (let offset = -1; offset <= 7; offset++) {
    days.push({ date: addDays(now.date, offset), spans: [ALL_DAY] });
  }
  return {
    id: 'olin-library',
    name: 'Olin Library',
    campus: 'olin',
    spot: spot('olin-milas-hall'),
    days,
  };
}

// ---------- Loading ----------

export type HornResult = {
  place: Place;
  /** "live" came from LibCal just now or recently. "saved" is the bundled calendar. */
  source: 'live' | 'saved';
  /** Epoch ms when this data was fetched. Missing for the saved calendar. */
  loadedAt?: number;
  /** The date the saved calendar was captured. Missing for live data. */
  savedOn?: string;
};

async function fetchGrid(): Promise<LibCalGrid> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(FEED, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`LibCal answered ${response.status}`);
    const body = (await response.json()) as LibCalGrid;
    if (!Array.isArray(body?.locations)) throw new Error('LibCal sent an unexpected shape');
    return body;
  } finally {
    clearTimeout(timer);
  }
}

let cache: { date: string; at: number; place: Place } | null = null;

export async function loadHorn(
  now: CampusNow,
  options: { force?: boolean } = {}
): Promise<HornResult> {
  const age = cache ? Date.now() - cache.at : Infinity;
  const sameDay = cache?.date === now.date;
  if (cache && sameDay && age < (options.force ? MIN_REFETCH_MS : FRESH_MS)) {
    return { place: cache.place, source: 'live', loadedAt: cache.at };
  }
  try {
    const days = hornFromLibCal(await fetchGrid());
    if (!days.some((day) => day.date === now.date))
      throw new Error('LibCal had no hours for today');
    // The feed starts on Sunday. Last night can still matter on a Sunday morning, so borrow
    // it from the saved calendar when the feed does not reach back that far.
    const yesterday = addDays(now.date, -1);
    if (!days.some((day) => day.date === yesterday)) {
      const borrowed = savedDays.find((day) => day.date === yesterday);
      if (borrowed) days.unshift(borrowed);
    }
    cache = { date: now.date, at: Date.now(), place: hornPlace(days) };
    return { place: cache.place, source: 'live', loadedAt: cache.at };
  } catch {
    // Keep showing the last good live answer from today if we have one.
    if (cache && sameDay) return { place: cache.place, source: 'live', loadedAt: cache.at };
    return { place: hornFromSaved(), source: 'saved', savedOn: snapshot.captured };
  }
}

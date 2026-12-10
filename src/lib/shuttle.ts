/**
 * A shuttle that runs a fixed loop on a fixed timetable: what leaves next, and where it goes.
 *
 * This only knows the published schedule. It does not know where the bus is.
 *
 * Pure functions only. No React Native imports, so this runs in plain Jest.
 */

import {
  addDays,
  type CampusNow,
  formatClock,
  parseClock,
  WEEKDAY_KEYS,
  type WeekdayKey,
  weekdayOf,
} from './time';

export type Stop = {
  id: string;
  /** How the published timetable names it. */
  name: string;
  /** How the app prints it: "Babson, Hollister lot". */
  short: string;
  /** Which campus it is on. */
  campus: string;
  /** Minutes after the trip leaves its first stop. */
  offset: number;
};

/** A set of trips that run on the same days. Departures are "HH:MM" from the first stop. */
export type Run = {
  days: readonly WeekdayKey[];
  departures: readonly string[];
  /** Something riders should know about these trips, in the app's own words. */
  caveat?: string;
};

export type Timetable = { stops: readonly Stop[]; runs: readonly Run[] };

export type Call = { stop: Stop; at: number };

export type Departure = {
  /** When it leaves the chosen stop, in minutes after today's midnight. 1440 and up is a later day. */
  at: number;
  /** The date the trip runs on, YYYY-MM-DD. */
  date: string;
  /** Where it goes next, in order, with times on the same clock. */
  then: Call[];
};

export type Board = {
  /** The one that most recently left, within the last day. It may be running late. */
  last?: Departure;
  /** The next one and everything after it on the same date. Empty when nothing runs this week. */
  upcoming: Departure[];
};

/** When trips leave the first stop on a date, in minutes after that date's midnight. */
export function tripStartsOn(date: string, timetable: Timetable): number[] {
  const weekday = WEEKDAY_KEYS[weekdayOf(date)];
  const starts = new Set<number>();
  for (const run of timetable.runs) {
    if (!run.days.includes(weekday)) continue;
    for (const clock of run.departures) starts.add(parseClock(clock));
  }
  return [...starts].sort((a, b) => a - b);
}

/** What riders should know about the trips that run on a date. Usually nothing. */
export function caveatsOn(date: string, timetable: Timetable): string[] {
  const weekday = WEEKDAY_KEYS[weekdayOf(date)];
  return timetable.runs.flatMap((run) =>
    run.caveat && run.days.includes(weekday) ? [run.caveat] : []
  );
}

/**
 * The stops worth riding to from here: everything later on the loop, minus the tail that
 * only brings the bus back to the campus you are leaving.
 */
function destinations(origin: Stop, timetable: Timetable): Stop[] {
  const later = timetable.stops.filter((stop) => stop.offset > origin.offset);
  while (later.length > 0 && later[later.length - 1].campus === origin.campus) later.pop();
  return later;
}

/** What is leaving a stop: the last one out, and the rest of the day's departures. */
export function boardAt(stopId: string, now: CampusNow, timetable: Timetable): Board {
  const origin = timetable.stops.find((stop) => stop.id === stopId);
  if (!origin) return { upcoming: [] };
  const next = destinations(origin, timetable);

  // Yesterday is included so a late trip that passes this stop after midnight still counts.
  const all: Departure[] = [];
  for (let offset = -1; offset <= 7; offset++) {
    const date = addDays(now.date, offset);
    for (const start of tripStartsOn(date, timetable)) {
      const base = offset * 1440 + start;
      all.push({
        at: base + origin.offset,
        date,
        then: next.map((stop) => ({ stop, at: base + stop.offset })),
      });
    }
  }
  all.sort((a, b) => a.at - b.at);

  const last = all.filter((departure) => departure.at < now.minutes).pop();
  const first = all.find((departure) => departure.at >= now.minutes);
  return {
    last: last && now.minutes - last.at <= 1440 ? last : undefined,
    upcoming: first ? all.filter((d) => d.at >= first.at && d.date === first.date) : [],
  };
}

/** A shuttle due this soon gets the "right now" signal. */
export const SOON_MINUTES = 10;

export type ShuttleHeadline = {
  line: string;
  /** True when it is close enough to hurry for. */
  soon: boolean;
  /**
   * What the line says, so the screen knows what is left to add:
   * "none" nothing is coming, "later" the next one is on another day,
   * "wait" it counts minutes, "clock" it already names the time.
   */
  kind: 'none' | 'later' | 'wait' | 'clock';
};

/** The one line that answers "when is the next shuttle". */
export function shuttleHeadline(board: Board, now: CampusNow): ShuttleHeadline {
  const next = board.upcoming[0];
  if (!next) return { line: 'no shuttle this week', soon: false, kind: 'none' };
  if (next.at >= 1440) {
    // Nothing else leaves before midnight. Say whether today had any at all.
    const ranToday = board.last != null && board.last.at >= 0;
    const line = ranToday ? 'no more shuttles today' : 'no shuttle today';
    return { line, soon: false, kind: 'later' };
  }
  const wait = next.at - now.minutes;
  if (wait <= 0) return { line: 'shuttle leaving now', soon: true, kind: 'wait' };
  if (wait < 60) {
    return { line: `next shuttle in ${wait} min`, soon: wait <= SOON_MINUTES, kind: 'wait' };
  }
  return { line: `next shuttle at ${formatClock(next.at)}`, soon: false, kind: 'clock' };
}

/**
 * Split departures wherever the gap is longer than the usual wait, so each group is one
 * unbroken run of trips. The gaps are the breaks in the published table.
 */
export function unbrokenRuns(departures: readonly Departure[], usualGap = 30): Departure[][] {
  const runs: Departure[][] = [];
  for (const departure of departures) {
    const run = runs[runs.length - 1];
    if (run && departure.at - run[run.length - 1].at <= usualGap) run.push(departure);
    else runs.push([departure]);
  }
  return runs;
}

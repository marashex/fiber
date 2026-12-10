/**
 * Open or closed, and the one line that says so.
 *
 * Pure functions only. No React Native imports, so this runs in plain Jest.
 */

import type { Spot } from './geo';
import { addDays, type CampusNow, daysBetween, formatClock, monthDay, weekdayShort } from './time';

export type Campus = 'olin' | 'babson';

/** One stretch of being open on a given day. */
export type Span = {
  /** Minutes after that day's midnight. */
  start: number;
  /** Minutes after that day's midnight. Above 1440 means it runs past midnight. */
  end: number;
  /** A meal name, when the place has them ("dinner"). */
  label?: string;
};

export type Day = {
  /** YYYY-MM-DD */
  date: string;
  spans: Span[];
};

export type Place = {
  id: string;
  name: string;
  campus: Campus;
  /** The building it is in, when we know. */
  spot?: Spot;
  /** Any days we know about. Days that are missing count as unknown, not closed. */
  days: Day[];
};

export type Status =
  | {
      open: true;
      label?: string;
      /** Minutes after today's midnight. Can be above 1440. */
      until: number;
      /** Open for at least the next 24 hours, or for as far ahead as we have hours. */
      allDay: boolean;
      /** Still open at the end of the hours we have, so `until` is not a real closing time. */
      openEnded: boolean;
    }
  | {
      open: false;
      /** Missing when nothing later shows up in the days we know about. */
      next?: { label?: string; at: number };
    };

type Interval = { start: number; end: number; label?: string };

/** Lay every span out on one line of minutes, with 0 at today's midnight. */
function timeline(place: Place, now: CampusNow): Interval[] {
  const intervals: Interval[] = [];
  for (const day of place.days) {
    const offset = daysBetween(now.date, day.date) * 1440;
    for (const span of day.spans) {
      if (span.end <= span.start) continue;
      intervals.push({ start: offset + span.start, end: offset + span.end, label: span.label });
    }
  }
  return intervals.sort((a, b) => a.start - b.start);
}

/** The end of the last day we have hours for, on the same line of minutes. */
function knownUntil(place: Place, now: CampusNow): number {
  return Math.max(...place.days.map((day) => (daysBetween(now.date, day.date) + 1) * 1440));
}

export function statusAt(place: Place, now: CampusNow): Status {
  const intervals = timeline(place, now);
  const current = intervals.find((i) => i.start <= now.minutes && now.minutes < i.end);

  if (current) {
    let until = current.end;
    // A meal ends when it ends. Unlabeled hours run on through anything that touches them,
    // like one day's late close meeting the next day's open.
    if (!current.label) {
      for (const next of intervals) {
        if (next.start <= until && next.end > until && !next.label) until = next.end;
      }
    }
    // When a place is still open at the very end of the hours we have, we do not know its
    // closing time at all. And a closing time more than a day out is not today's news.
    const openEnded = !current.label && until === knownUntil(place, now);
    const allDay = openEnded || until - now.minutes >= 1440;
    return { open: true, label: current.label, until, allDay, openEnded };
  }

  const next = intervals.find((i) => i.start > now.minutes);
  return next ? { open: false, next: { label: next.label, at: next.start } } : { open: false };
}

/** "8pm" when it is within a day, "Mon 11am" within a week, "Jan 4 8:30am" past that. */
export function when(at: number, now: CampusNow): string {
  const clock = formatClock(at);
  if (at - now.minutes < 1440) return clock;
  const days = Math.floor(at / 1440);
  return days < 7
    ? `${weekdayShort(now.weekday + days)} ${clock}`
    : `${monthDay(addDays(now.date, days))} ${clock}`;
}

/** The short form, for a row that already shows the place name. */
export function rowLine(status: Status, now: CampusNow): string {
  if (status.open) return status.allDay ? 'open 24 hours' : `until ${formatClock(status.until)}`;
  return status.next ? `opens ${when(status.next.at, now)}` : 'closed';
}

/** The full sentence, for when the line stands on its own. */
export function headline(status: Status, now: CampusNow): string {
  if (status.open) {
    if (status.allDay) return 'open 24 hours';
    return `${status.label ?? 'open'} until ${formatClock(status.until)}`;
  }
  if (!status.next) return 'closed';
  const soon = status.next.at - now.minutes < 1440;
  // Non-breaking spaces keep "at 7:30am" and "Jan 4 8:30am" together when the line wraps.
  return status.next.label && soon
    ? `closed until ${status.next.label} at\u00A0${formatClock(status.next.at)}`
    : `closed until ${when(status.next.at, now).replace(/ /g, '\u00A0')}`;
}

export type SpanState = 'past' | 'now' | 'later';

/** Where a span of today sits relative to now. */
export function spanState(span: Span, now: CampusNow): SpanState {
  if (now.minutes >= span.end) return 'past';
  return now.minutes >= span.start ? 'now' : 'later';
}

/** Today's spans for a place, in order. Empty when today is closed or unknown. */
export function spansToday(place: Place, now: CampusNow): Span[] {
  return place.days.find((day) => day.date === now.date)?.spans ?? [];
}

/** False when we have no hours at all for that date, which is not the same as closed. */
export function hasHoursFor(place: Place, date: string): boolean {
  return place.days.some((day) => day.date === date);
}

/**
 * One date's hours in words: "10am to 9pm", "all day", "closed".
 * Undefined when we have nothing for that date.
 */
export function dayLine(place: Place, date: string): string | undefined {
  const day = place.days.find((known) => known.date === date);
  if (!day) return undefined;

  // How far into this date the night before is still open.
  const before = place.days.find((known) => known.date === addDays(date, -1));
  const carried = Math.max(0, ...(before?.spans ?? []).map((span) => span.end - 1440));

  let covered = carried;
  for (const span of [...day.spans].sort((a, b) => a.start - b.start)) {
    if (span.start <= covered) covered = Math.max(covered, span.end);
  }
  if (covered >= 1440) return 'all day';
  if (day.spans.length === 0) return carried > 0 ? `closes at ${formatClock(carried)}` : 'closed';
  return day.spans
    .map((span) => `${formatClock(span.start)} to ${formatClock(span.end)}`)
    .join(', ');
}

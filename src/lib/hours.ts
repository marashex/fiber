/**
 * Open or closed, and the one line that says so.
 *
 * Pure functions only. No React Native imports, so this runs in plain Jest.
 */

import { type CampusNow, daysBetween, formatClock, weekdayShort } from './time';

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
  /** Any days we know about. Days that are missing count as unknown, not closed. */
  days: Day[];
};

export type Status =
  | {
      open: true;
      label?: string;
      /** Minutes after today's midnight. Can be above 1440. */
      until: number;
      allDay: boolean;
    }
  | {
      open: false;
      /** Missing when nothing later shows up in the days we know about. */
      next?: { label?: string; at: number };
    };

type Interval = { start: number; end: number; label?: string; allDay: boolean };

/** Lay every span out on one line of minutes, with 0 at today's midnight. */
function timeline(place: Place, now: CampusNow): Interval[] {
  const intervals: Interval[] = [];
  for (const day of place.days) {
    const offset = daysBetween(now.date, day.date) * 1440;
    for (const span of day.spans) {
      if (span.end <= span.start) continue;
      intervals.push({
        start: offset + span.start,
        end: offset + span.end,
        label: span.label,
        allDay: span.start <= 0 && span.end >= 1440,
      });
    }
  }
  return intervals.sort((a, b) => a.start - b.start);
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
    return { open: true, label: current.label, until, allDay: current.allDay };
  }

  const next = intervals.find((i) => i.start > now.minutes);
  return next ? { open: false, next: { label: next.label, at: next.start } } : { open: false };
}

/** "8pm" when it is within a day, "Mon 11am" when it is further out. */
function when(at: number, now: CampusNow): string {
  if (at - now.minutes < 1440) return formatClock(at);
  return `${weekdayShort(now.weekday + Math.floor(at / 1440))} ${formatClock(at)}`;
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
  // The non-breaking space keeps "at 7:30am" together when the line wraps.
  return status.next.label && soon
    ? `closed until ${status.next.label} at ${formatClock(status.next.at)}`
    : `closed until ${when(status.next.at, now)}`;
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

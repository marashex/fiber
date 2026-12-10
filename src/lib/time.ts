/**
 * Campus clock. Everything in the app is decided in campus time, not phone time,
 * so the app is still right when someone opens it from another time zone.
 *
 * Pure functions only. No React Native imports, so this runs in plain Jest.
 */

export const CAMPUS_TIME_ZONE = 'America/New_York';

export type CampusNow = {
  /** Campus calendar date, YYYY-MM-DD. */
  date: string;
  /** Minutes since campus midnight, 0 to 1439. */
  minutes: number;
  /** 0 is Sunday. */
  weekday: number;
};

export const WEEKDAY_KEYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const;

export type WeekdayKey = (typeof WEEKDAY_KEYS)[number];

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const pad = (n: number) => String(n).padStart(2, '0');

export function campusNow(at: Date = new Date()): CampusNow {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: CAMPUS_TIME_ZONE,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      weekday: 'short',
    }).formatToParts(at);
    const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
    const date = `${get('year')}-${get('month')}-${get('day')}`;
    // Engines differ here. Some print 24 for midnight, and some ignore hourCycle and
    // answer on a 12 hour clock with an am/pm part. Handle both.
    const period = get('dayPeriod').toLowerCase();
    const rawHour = Number(get('hour'));
    const hour = period ? (rawHour % 12) + (period.startsWith('p') ? 12 : 0) : rawHour % 24;
    const minutes = hour * 60 + Number(get('minute'));
    const weekday = WEEKDAY_SHORT.indexOf(get('weekday') as (typeof WEEKDAY_SHORT)[number]);
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && weekday >= 0 && Number.isFinite(minutes)) {
      return { date, minutes, weekday };
    }
  } catch {
    // Fall through to phone time.
  }
  return {
    date: `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`,
    minutes: at.getHours() * 60 + at.getMinutes(),
    weekday: at.getDay(),
  };
}

function toUtcMs(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

/** Calendar math on YYYY-MM-DD strings. Done in UTC so daylight saving never shifts a date. */
export function addDays(date: string, days: number): string {
  const shifted = new Date(toUtcMs(date) + days * 86_400_000);
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`;
}

/** Whole days from `from` to `to`. Negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / 86_400_000);
}

export function weekdayOf(date: string): number {
  return new Date(toUtcMs(date)).getUTCDay();
}

export function weekdayShort(weekday: number): string {
  return WEEKDAY_SHORT[((weekday % 7) + 7) % 7];
}

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/** "2026-12-18" to "Dec 18". */
export function monthDay(date: string): string {
  const [, month, day] = date.split('-').map(Number);
  return `${MONTH_SHORT[month - 1]} ${day}`;
}

/** "2026-12-10" to "thursday, Dec 10", for the line under a screen's title. */
export function longDate(date: string): string {
  return `${WEEKDAY_KEYS[weekdayOf(date)]}, ${monthDay(date)}`;
}

/** "07:30" to 450. "24:00" is allowed and means the end of the day. */
export function parseClock(clock: string): number {
  const [hours, minutes] = clock.split(':').map(Number);
  return hours * 60 + (minutes || 0);
}

/** 450 to "7:30am". Any minute count works, including ones past midnight. */
export function formatClock(minutes: number): string {
  const wrapped = ((minutes % 1440) + 1440) % 1440;
  const hours = Math.floor(wrapped / 60);
  const mins = wrapped % 60;
  if (mins === 0 && hours === 0) return 'midnight';
  if (mins === 0 && hours === 12) return 'noon';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}${mins === 0 ? '' : `:${pad(mins)}`}${hours < 12 ? 'am' : 'pm'}`;
}

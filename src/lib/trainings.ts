/**
 * Olin Shop training sign-up times, from the copy the shop tracker extension publishes.
 *
 * The sheet itself needs an Olin login, so the site can't read it. The extension
 * (extensions/shop-tracker) reads it, cleans it (no sign-up names) and publishes a JSON copy
 * (see toFeed in extensions/shop-tracker/lib.js). This file checks that copy and picks out what
 * is still upcoming.
 *
 * Dates and times are campus time (see time.ts). Pure functions only.
 */

import { type CampusNow, daysBetween } from './time';

export type Training = {
  /** Stays the same across copies of the sheet, so a star sticks to it. */
  key: string;
  /** The sheet tab it came from, which is the shop or tool. */
  tab: string;
  /** The kind of training, or the tab's name when the sheet doesn't say. */
  type: string;
  /** Who runs it, when the sheet says in a trainer column. */
  who: string;
  /** Campus date, YYYY-MM-DD. */
  date: string;
  /** Minutes since campus midnight, when the sheet gives a time that can be read. */
  start: number | null;
  end: number | null;
  /** The time as written, for when it can't be read. */
  timeText: string;
  /** Open spots, when the sheet gives a number or has one sign-up column per person. */
  spots: number | null;
  /** The availability cell as written, like "full" or "waitlist". */
  availText: string;
  open: boolean;
};

export type InfoLine = { text: string; url: string };

/** A block of description on a tab, usually one per training type. */
export type InfoSection = { type: string; lines: InfoLine[]; materials: string };

export type ShopTab = {
  name: string;
  /** Soonest first. */
  trainings: Training[];
  info: InfoSection[];
  /** A "materials" link for the whole tab. */
  materials: string;
  /** False when no row on the tab had a date: an info-only tab, or one read wrong. */
  hasDates: boolean;
};

export type ShopFeed = {
  /** Epoch ms when the extension last read the sheet. */
  checkedAt: number;
  /** Epoch ms when the sheet last changed, as far as the extension saw. */
  changedAt: number;
  tabs: ShopTab[];
};

/** Only web links are kept, so a sheet can't put a script behind a link. */
const webUrl = (value: unknown) =>
  typeof value === 'string' && /^https?:\/\/\S+$/.test(value) ? value : '';
const text = (value: unknown) => (typeof value === 'string' ? value : '');
const minutes = (value: unknown) =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 2880
    ? value
    : null;
const list = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter((x) => x != null && typeof x === 'object') : [];

function readTraining(raw: Record<string, unknown>, tab: string): Training | null {
  const date = text(raw.date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const spots =
    typeof raw.spots === 'number' && Number.isFinite(raw.spots) ? Math.max(0, raw.spots) : null;
  return {
    key: text(raw.key) || [tab, date, text(raw.timeText)].join('|'),
    tab,
    type: text(raw.type) || tab,
    who: text(raw.who),
    date,
    start: minutes(raw.start),
    end: minutes(raw.end),
    timeText: text(raw.timeText),
    spots,
    availText: text(raw.availText),
    open: raw.open === true,
  };
}

/** The published JSON, checked. Null when it isn't a feed this site understands. */
export function readFeed(raw: unknown): ShopFeed | null {
  if (raw == null || typeof raw !== 'object') return null;
  const body = raw as Record<string, unknown>;
  const checkedAt = Date.parse(text(body.checkedAt));
  if (body.version !== 1 || !Array.isArray(body.tabs) || Number.isNaN(checkedAt)) return null;
  const changedAt = Date.parse(text(body.changedAt));

  const tabs = list(body.tabs)
    .map((tab): ShopTab | null => {
      const name = text(tab.name);
      if (!name) return null;
      return {
        name,
        hasDates: tab.hasDates !== false,
        materials: webUrl(tab.materials),
        info: list(tab.info)
          .map((section) => ({
            type: text(section.type),
            lines: list(section.lines)
              .map((line) => ({ text: text(line.text), url: webUrl(line.url) }))
              .filter((line) => line.text),
            materials: webUrl(section.materials),
          }))
          .filter((section) => section.lines.length > 0),
        trainings: list(tab.trainings)
          .map((training) => readTraining(training, name))
          .filter((training): training is Training => training != null)
          .sort((a, b) => a.date.localeCompare(b.date) || (a.start ?? 1e9) - (b.start ?? 1e9)),
      };
    })
    .filter((tab): tab is ShopTab => tab != null);

  return { checkedAt, changedAt: Number.isNaN(changedAt) ? checkedAt : changedAt, tabs };
}

/**
 * The times that haven't started yet. The copy can be up to half an hour old, so this is
 * checked again on the site. A time with no clock time counts until its day is over.
 */
export function upcoming(trainings: Training[], now: CampusNow): Training[] {
  return trainings.filter(
    (t) => t.date > now.date || (t.date === now.date && (t.start == null || t.start >= now.minutes))
  );
}

/** Minutes from `then` to `now`, both campus clock readings. */
export function minutesSince(then: CampusNow, now: CampusNow): number {
  return daysBetween(then.date, now.date) * 1440 + now.minutes - then.minutes;
}

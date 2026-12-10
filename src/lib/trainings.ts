/**
 * Olin Shop training sign-up times, read from one tab of the training sheet.
 *
 * Ported from the shop tracker extension (extensions/shop-tracker/lib.js). The sheet is laid
 * out by hand and differs from tab to tab, so columns are found by their header words and, when
 * that fails, by what their cells look like. Rows without a date are read as descriptions.
 *
 * Dates and times are campus time (see time.ts). Pure functions only.
 */

import { addDays, type CampusNow, daysBetween } from './time';
import type { SheetTab } from './xlsx';

export type Training = {
  /** Stays the same across copies of the sheet, so a star sticks to it. */
  key: string;
  /** The sheet tab it came from, which is the shop or tool. */
  tab: string;
  /** The kind of training, or the tab's name when the sheet doesn't say. */
  type: string;
  /** Who runs it, when the sheet says. */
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
  /** Today and later, soonest first. */
  trainings: Training[];
  info: InfoSection[];
  /** A "materials" link for the whole tab. */
  materials: string;
  /** False when no row on the tab had a date: an info-only tab, or one read wrong. */
  hasDates: boolean;
  /** Dated rows dropped for being in the past. */
  past: number;
};

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const WEEKDAY = '(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\\.?,?\\s+';
const MONTH_DAY = new RegExp(
  `^(?:${WEEKDAY})?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?\\s+(\\d{1,2})(?:,?\\s+(\\d{4}))?`,
  'i'
);
const NUMERIC_DATE = new RegExp(`^(?:${WEEKDAY})?(\\d{1,2})[/-](\\d{1,2})(?:[/-](\\d{2,4}))?`, 'i');
const STRICT_DATE =
  /^(?:(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?,?\s+)?(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2}|\d{1,2}[/-]\d{1,2})/i;
const TIME_RE = /\b\d{1,2}(?::\d{2})?\s*(?:am|pm)\b|\b\d{1,2}:\d{2}\b/i;
const SIGN_RE =
  /student|attendee|participant|signed|sign.?up|^name|slot\s*#?\s*\d|seat\s*#?\s*\d|person\s*\d|registered|reserved|trainee|member/i;
const MATERIALS_RE = /materials?/i;
const HEADER_WORD =
  /date|time|start|end|avail|spot|seat|slot|sign|session|train|class|status|open|name|student|instructor|capacity|when|day/i;
const URL_RE = /^https?:\/\/\S+$/;
/** Days back before a date with no year is taken to mean next year. */
const ROLLOVER_DAYS = 120;
/** Excel counts days from here. */
const EXCEL_EPOCH = '1899-12-30';

const pad = (n: number) => String(n).padStart(2, '0');

/** "Tue, Dec 15th" to "Tue, Dec 15". */
const normalizeDate = (text: string) =>
  text
    .replace(/(\d)(?:st|nd|rd|th)\b/gi, '$1')
    .replace(/\bSept\b/i, 'Sep')
    .replace(/\s+/g, ' ')
    .trim();

/** Only web links are kept, so a sheet can't put a script behind a link. */
const safeUrl = (url: string) => (URL_RE.test(url) ? url : '');

/** A sheet's "-" or "–" means nothing. */
const clean = (text: string) => (text && text !== '-' && text !== '–' ? text : '');

/** A date in a sheet cell to YYYY-MM-DD, or null. With no year, the next one that fits. */
export function readDate(text: string, today: string): string | null {
  const t = normalizeDate(text);
  let month: number;
  let day: number;
  let year: number | null = null;
  const words = MONTH_DAY.exec(t);
  const numbers = words ? null : NUMERIC_DATE.exec(t);
  if (words) {
    month = MONTHS.indexOf(words[1].toLowerCase()) + 1;
    day = Number(words[2]);
    if (words[3]) year = Number(words[3]);
  } else if (numbers) {
    month = Number(numbers[1]);
    day = Number(numbers[2]);
    if (numbers[3]) year = Number(numbers[3]) + (numbers[3].length === 2 ? 2000 : 0);
  } else {
    return null;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const on = (y: number) => `${y}-${pad(month)}-${pad(day)}`;
  if (year != null) return on(year);
  const thisYear = Number(today.slice(0, 4));
  return daysBetween(on(thisYear), today) > ROLLOVER_DAYS ? on(thisYear + 1) : on(thisYear);
}

/** "2pm", "14:30", "2:00 PM", or an Excel day fraction like "0.5", to minutes. */
export function readTime(text: string): number | null {
  if (/^0?\.\d+$|^0$|^1$/.test(text)) return Math.round(parseFloat(text) * 1440);
  return readClock(text);
}

/** Like readTime, without day fractions, for the pieces of a range: the 1 in "1-3pm" is 1pm. */
function readClock(text: string): number | null {
  const m = /(\d{1,2})(?::(\d{2}))?\s*(am|pm|a|p)?/i.exec(text);
  if (!m) return null;
  let hours = Number(m[1]);
  const period = (m[3] ?? '').toLowerCase();
  if (period.startsWith('p') && hours < 12) hours += 12;
  if (period.startsWith('a') && hours === 12) hours = 0;
  return hours * 60 + Number(m[2] ?? 0);
}

/** "1-3pm" to [780, 900]. A pm on the end carries to the start when that makes sense. */
function readTimeRange(text: string): [number | null, number | null] {
  if (/^0?\.\d+$/.test(text)) return [readTime(text), null];
  const parts = text.split(/\s*(?:-|–|—|to)\s*/i);
  let start = readClock(parts[0]);
  const end = parts[1] ? readClock(parts[1]) : null;
  if (start == null) return [null, null];
  if (end != null && /pm/i.test(parts[1]) && !/am|pm/i.test(parts[0]) && start + 720 <= end)
    start += 720;
  return [start, end];
}

type Columns = {
  date: number;
  time: number;
  end: number;
  avail: number;
  type: number;
  name: number;
};

/** Finds the header row and which column holds what. */
function findColumns(rows: string[][]) {
  const headerLike = (row: string[]) =>
    row.filter((x) => x && x.length <= 28 && !/[:,]/.test(x) && HEADER_WORD.test(x)).length >= 2;
  const firstDated = rows.findIndex(
    (row) => !headerLike(row) && row.some((x) => STRICT_DATE.test(normalizeDate(x ?? '')))
  );
  // The header row nearest above the first dated row.
  let header = -1;
  for (let i = 0; i < rows.length && (firstDated < 0 || i < firstDated); i++)
    if (headerLike(rows[i])) header = i;

  const names = (header >= 0 ? rows[header] : []).map((h) => (h ?? '').toLowerCase());
  const width = Math.max(0, ...rows.map((row) => row.length));
  const data = rows.filter((_, i) => i !== header);
  const find = (test: (h: string) => boolean) => names.findIndex(test);
  const byLook = (re: RegExp, normalize: boolean) => {
    let best = -1;
    let bestCount = 0;
    for (let j = 0; j < width; j++) {
      const n = data.filter((row) =>
        re.test(normalize ? normalizeDate(row[j] ?? '') : (row[j] ?? ''))
      ).length;
      if (n > bestCount) {
        bestCount = n;
        best = j;
      }
    }
    return best;
  };

  const c: Columns = {
    date: find((h) => /date|day/.test(h)),
    time: find((h) => /time|start|when/.test(h)),
    end: find((h) => /^end|finish/.test(h)),
    avail: find((h) => /avail|spot|open|remain|capacity|status|left/.test(h) && !/\d/.test(h)),
    type: find((h) => /training type|session type|^type\b|type$/.test(h)),
    name: -1,
  };
  const trainer = find((h) => /trainer|instructor|staff|lead|run by|taught/.test(h));
  c.name =
    trainer >= 0
      ? trainer
      : find(
          (h) =>
            /class|course|title|topic|name/.test(h) && !/student|attendee|participant|email/.test(h)
        );
  if (c.date < 0) c.date = byLook(STRICT_DATE, true);
  if (c.time < 0 || c.time === c.date) c.time = byLook(TIME_RE, false);
  if (header < 0 && c.name < 0)
    c.name = [...Array(width).keys()].find((j) => j !== c.date && j !== c.time) ?? -1;
  if (c.name === c.type) c.name = -1;

  const used = [c.name, c.date, c.time, c.end, c.avail, c.type];
  const signUps = names
    .map((h, j) => (SIGN_RE.test(h) && !used.includes(j) ? j : -1))
    .filter((j) => j >= 0);
  return { header, c, signUps };
}

/** Reads one tab of the training sheet as of `now`. */
export function readShopTab(tab: SheetTab, now: CampusNow): ShopTab {
  const { rows } = tab;
  const { header, c, signUps } = findColumns(rows);
  const dateColumn = c.date >= 0 ? c.date : 0;

  // Links per row: real hyperlinks and bare URLs typed into cells.
  const rowLinks: Record<number, [number, string][]> = {};
  const addLink = (i: number, j: number, url: string) => {
    if (safeUrl(url)) (rowLinks[i] ??= []).push([j, url]);
  };
  for (const [key, url] of Object.entries(tab.links)) {
    const [i, j] = key.split(',').map(Number);
    addLink(i, j, url);
  }
  rows.forEach((row, i) => row.forEach((x, j) => URL_RE.test(x ?? '') && addLink(i, j, x)));
  let tabMaterials = '';
  rows.forEach((row, i) => {
    if (!tabMaterials && rowLinks[i] && row.some((x) => MATERIALS_RE.test(x ?? '')))
      tabMaterials = rowLinks[i][0][1];
  });

  const trainings: Training[] = [];
  const typeNames: Record<number, string> = {};
  const descriptions: Record<number, InfoLine[]> = {};
  const typeMaterials: Record<number, string> = {};
  const notes: InfoLine[] = [];
  let sawNames = false;
  let lastDate: string | null = null;
  let hasDates = false;
  let past = 0;

  for (let ri = 0; ri < rows.length; ri++) {
    if (ri === header) continue;
    const texts = Array.from(rows[ri], (x) => (x ?? '').trim());
    if (!texts.some(Boolean)) continue;

    let dateText = normalizeDate(texts[dateColumn] ?? '');
    let timeText = c.time >= 0 ? (texts[c.time] ?? '') : '';
    let date: string | null = null;
    let start: number | null = null;
    let end: number | null = null;
    if (c.time >= 0 && c.time === c.date) {
      const m = TIME_RE.exec(dateText);
      timeText = m ? m[0] : '';
      dateText = dateText
        .replace(TIME_RE, '')
        .replace(/\s+(at|@|-)?\s*$/i, '')
        .trim();
    }
    if (/^\d{4,6}(\.\d+)?$/.test(dateText) && Number(dateText) > 20000) {
      // An Excel date number. The fraction, if any, is the time of day.
      const serial = Number(dateText);
      date = addDays(EXCEL_EPOCH, Math.floor(serial));
      const minutes = Math.round((serial - Math.floor(serial)) * 1440);
      if (minutes > 0) start = minutes;
    } else if (dateText && STRICT_DATE.test(dateText)) {
      date = readDate(dateText, now.date);
    } else if (!dateText && TIME_RE.test(timeText) && lastDate) {
      // A second time under the same date.
      date = lastDate;
    }

    if (!date) {
      // A description row: a label in the date column, text under each training type.
      const label = texts[dateColumn] ?? '';
      if (/^(date|day)$/i.test(label)) continue;
      const values = texts
        .map((x, j) => [j, x] as const)
        .filter(([j, x]) => x && j !== dateColumn && !/^https?:\/\//.test(x));
      if (values.length === 0) {
        if (label.length > 20) notes.push({ text: label, url: '' });
        continue;
      }
      if (!label && !sawNames) {
        values.forEach(([j, x]) => (typeNames[j] = x));
        sawNames = true;
        continue;
      }
      const lead = label.replace(/:\s*$/, '');
      const isMaterials = texts.some((x) => MATERIALS_RE.test(x));
      values.forEach(([j, x]) => {
        const link = (rowLinks[ri] ?? []).find(([col]) => col === j)?.[1] ?? '';
        (descriptions[j] ??= []).push({ text: (lead ? `${lead}: ` : '') + x, url: link });
        if (link && isMaterials && !typeMaterials[j]) typeMaterials[j] = link;
      });
      continue;
    }

    hasDates = true;
    lastDate = date;
    const endText = c.end >= 0 ? (texts[c.end] ?? '') : '';
    if (endText) end = readTime(endText);
    if (timeText) {
      const [s, e] = readTimeRange(timeText);
      if (s != null) start = s;
      if (e != null) end = e;
    }

    const isPast = date < now.date || (date === now.date && start != null && start < now.minutes);
    if (isPast) {
      past++;
      continue;
    }

    // Spots: the availability column if there is one, else count names in the sign-up columns.
    const capacity = signUps.length || 1;
    const names = (x: string) => x.split(/[,;\n]|\band\b|&/i).filter((s) => s.trim()).length;
    const skip = [c.name, c.date, c.time, c.end, c.type];
    const cells = signUps.length
      ? signUps.map((j) => texts[j] ?? '')
      : texts.filter((x, j) => x && !skip.includes(j) && !/^https?:\/\//.test(x));
    const filled = cells.reduce((sum, x) => sum + (x ? names(x) : 0), 0);
    const availText = c.avail >= 0 ? (texts[c.avail] ?? '') : '';
    let spots: number | null = null;
    let open: boolean;
    if (availText) {
      const n = parseFloat(availText);
      if (/^\s*-?\d/.test(availText) && !Number.isNaN(n)) {
        spots = Math.max(0, n);
        open = n > 0;
      } else {
        open = !/full|closed|none|waitlist|taken|no\b/i.test(availText);
      }
    } else {
      spots = Math.max(0, capacity - filled);
      open = spots > 0;
    }

    const who = c.name >= 0 ? clean(texts[c.name] ?? '') : '';
    const type = (c.type >= 0 ? clean(texts[c.type] ?? '') : '') || tab.name;
    trainings.push({
      key: [tab.name, type, who, date, timeText].join('|'),
      tab: tab.name,
      type,
      who,
      date,
      start,
      end,
      timeText,
      spots,
      availText,
      open,
    });
  }

  const columns = [...new Set([...Object.keys(typeNames), ...Object.keys(descriptions)])]
    .map(Number)
    .sort((a, b) => a - b);
  const info: InfoSection[] = columns
    .map((j) => ({
      type: typeNames[j] ?? '',
      lines: (descriptions[j] ?? []).slice(0, 10),
      materials: typeMaterials[j] ?? '',
    }))
    .filter((section) => section.lines.length > 0);
  if (notes.length) info.unshift({ type: '', lines: notes.slice(0, 6), materials: '' });

  trainings.sort((a, b) => a.date.localeCompare(b.date) || (a.start ?? 1e9) - (b.start ?? 1e9));
  return { name: tab.name, trainings, info, materials: tabMaterials, hasDates, past };
}

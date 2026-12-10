/**
 * The BOW shuttle: one bus looping Wellesley, Olin and Babson.
 *
 * The timetable is in data/bow-shuttle.json, transcribed from Wellesley's shuttle page. It is
 * a schedule, not tracking, and the page gives no dates for breaks. Read the notes in the data
 * file before trusting it, and edit that file when the schedule changes.
 */

import raw from '../../data/bow-shuttle.json';
import type { Run, Stop, Timetable } from '../lib/shuttle';

export const bow: Timetable = {
  stops: raw.stops as Stop[],
  runs: raw.runs as Run[],
};

export const bowOperator = { name: raw.operator, phone: raw.phone };

/** The stops you can pick as "from", in the order the picker shows them. */
export const BOW_ORIGINS = [
  { value: 'olin-east-hall', label: 'olin', leaves: 'East Hall' },
  { value: 'babson-hollister', label: 'babson', leaves: "Babson's Hollister lot" },
  { value: 'wellesley-campus-center', label: 'wellesley', leaves: "Wellesley's Campus Center" },
] as const;

export type BowOrigin = (typeof BOW_ORIGINS)[number]['value'];

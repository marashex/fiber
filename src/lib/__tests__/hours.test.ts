import {
  type Day,
  dayLine,
  hasHoursFor,
  headline,
  type Place,
  rowLine,
  statusAt,
  when,
} from '../hours';
import { type CampusNow, parseClock, weekdayOf } from '../time';

const place = (days: Day[]): Place => ({ id: 'p', name: 'P', campus: 'babson', days });

const at = (date: string, clock: string): CampusNow => ({
  date,
  minutes: parseClock(clock),
  weekday: weekdayOf(date),
});

const line = (days: Day[], date: string, clock: string) => {
  const now = at(date, clock);
  return headline(statusAt(place(days), now), now);
};

// 2026-12-07 is a Monday.
describe('how long a place stays open', () => {
  it('gives the closing time when it is within a day', () => {
    const days = [
      { date: '2026-12-07', spans: [{ start: 600, end: 1260 }] },
      { date: '2026-12-08', spans: [{ start: 600, end: 1260 }] },
    ];
    expect(line(days, '2026-12-07', '12:00')).toBe('open until 9pm');
  });

  it('runs on through days that hand over to each other, like 2am to 2am', () => {
    const days = [
      { date: '2026-12-07', spans: [{ start: 120, end: 1560 }] },
      { date: '2026-12-08', spans: [{ start: 120, end: 1560 }] },
      { date: '2026-12-09', spans: [{ start: 120, end: 1260 }] },
      { date: '2026-12-10', spans: [] },
    ];
    // Monday noon: it stays open until Wednesday 9pm, which is more than a day away.
    expect(line(days, '2026-12-07', '12:00')).toBe('open 24 hours');
    // Wednesday noon: now the closing time is today's news.
    expect(line(days, '2026-12-09', '12:00')).toBe('open until 9pm');
  });

  it('knows the difference between a far-off closing time and none at all', () => {
    const days = [
      { date: '2026-12-07', spans: [{ start: 0, end: 1440 }] },
      { date: '2026-12-08', spans: [{ start: 0, end: 1260 }] },
      { date: '2026-12-09', spans: [] },
    ];
    // Monday 9am: open until Tuesday 9pm. Too far off for the big line, but it is a real time.
    const monday = at('2026-12-07', '09:00');
    expect(statusAt(place(days), monday)).toEqual({
      open: true,
      label: undefined,
      until: 1440 + 1260,
      allDay: true,
      openEnded: false,
    });
    // With only Monday known, there is no closing time to give.
    const justMonday = statusAt(place(days.slice(0, 1)), monday);
    expect(justMonday).toMatchObject({ open: true, allDay: true, openEnded: true });
  });

  it('does not invent a closing time at the edge of the hours it has', () => {
    const allDay = [{ start: 0, end: 1440 }];
    const known = [
      { date: '2026-12-07', spans: allDay },
      { date: '2026-12-08', spans: allDay },
    ];
    // Tuesday 11pm, and Tuesday is the last day we know. It may well stay open.
    expect(line(known, '2026-12-08', '23:00')).toBe('open 24 hours');
    // Once Wednesday is known to be closed, midnight is a real closing time.
    const closedNext = [...known, { date: '2026-12-09', spans: [] }];
    expect(line(closedNext, '2026-12-08', '23:00')).toBe('open until midnight');
  });

  it('still trusts a close after midnight on the last day it knows', () => {
    const days = [{ date: '2026-12-08', spans: [{ start: 600, end: 1560 }] }];
    expect(line(days, '2026-12-08', '23:00')).toBe('open until 2am');
  });
});

describe('when', () => {
  const now = at('2026-12-07', '12:00');

  it('is a bare clock time inside the next 24 hours', () => {
    expect(when(1200, now)).toBe('8pm');
    expect(when(1440 + 660, now)).toBe('11am'); // tomorrow, 23 hours away
  });

  it('adds the weekday for the rest of the week', () => {
    expect(when(1440 + 780, now)).toBe('Tue 1pm');
    expect(when(6 * 1440 + 600, now)).toBe('Sun 10am');
  });

  it('switches to the date a week or more out, so "Mon" never means the wrong Monday', () => {
    expect(when(7 * 1440 + 510, now)).toBe('Dec 14 8:30am');
    expect(when(28 * 1440 + 510, now)).toBe('Jan 4 8:30am');
  });

  it('shows up in the closed lines', () => {
    const days: Day[] = [];
    for (let day = 23; day <= 31; day++) days.push({ date: `2026-12-${day}`, spans: [] });
    for (let day = 1; day <= 3; day++) days.push({ date: `2027-01-0${day}`, spans: [] });
    days.push({ date: '2027-01-04', spans: [{ start: 510, end: 990 }] });
    const wednesday = at('2026-12-23', '12:00');
    const status = statusAt(place(days), wednesday);
    // The date and time are joined with non-breaking spaces, so they wrap as one piece.
    expect(headline(status, wednesday)).toBe('closed until Jan\u00A04\u00A08:30am');
    expect(rowLine(status, wednesday)).toBe('opens Jan 4 8:30am');
  });
});

describe('dayLine', () => {
  const days: Day[] = [
    { date: '2026-12-05', spans: [{ start: 600, end: 1260 }] },
    { date: '2026-12-06', spans: [{ start: 600, end: 1560 }] },
    { date: '2026-12-07', spans: [{ start: 120, end: 1560 }] },
    { date: '2026-12-08', spans: [{ start: 120, end: 1440 }] },
    { date: '2026-12-09', spans: [{ start: 0, end: 1440 }] },
    { date: '2026-12-10', spans: [{ start: 0, end: 1260 }] },
    { date: '2026-12-11', spans: [{ start: 600, end: 1560 }] },
    { date: '2026-12-12', spans: [] },
    { date: '2026-12-13', spans: [] },
    {
      date: '2026-12-14',
      spans: [
        { start: 0, end: 120 },
        { start: 450, end: 1560 },
      ],
    },
  ];
  const library = place(days);

  it('writes ordinary hours the way the library does', () => {
    expect(dayLine(library, '2026-12-05')).toBe('10am to 9pm');
    expect(dayLine(library, '2026-12-06')).toBe('10am to 2am');
  });

  it('says all day when the night before carries it through', () => {
    expect(dayLine(library, '2026-12-07')).toBe('all day'); // open to 2am, then 2am to 2am
    expect(dayLine(library, '2026-12-08')).toBe('all day'); // open to 2am, then 2am to midnight
    expect(dayLine(library, '2026-12-09')).toBe('all day'); // a plain 24 hours
  });

  it('keeps a day that starts at midnight and ends in the evening as it is', () => {
    expect(dayLine(library, '2026-12-10')).toBe('midnight to 9pm');
  });

  it('says when a closed day still has last night running into it', () => {
    expect(dayLine(library, '2026-12-12')).toBe('closes at 2am');
    expect(dayLine(library, '2026-12-13')).toBe('closed');
  });

  it('lists two stretches when a day has two', () => {
    expect(dayLine(library, '2026-12-14')).toBe('midnight to 2am, 7:30am to 2am');
  });

  it('is undefined for a date with no hours, which is not the same as closed', () => {
    expect(dayLine(library, '2026-12-15')).toBeUndefined();
    expect(hasHoursFor(library, '2026-12-15')).toBe(false);
    expect(hasHoursFor(library, '2026-12-13')).toBe(true);
  });
});

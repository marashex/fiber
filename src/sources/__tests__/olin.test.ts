import { headline, rowLine, spansToday, statusAt } from '../../lib/hours';
import { type CampusNow, parseClock, weekdayOf } from '../../lib/time';
import { olinDiningHall, periodsOn, type RawWeekly } from '../olin';

const at = (date: string, clock: string): CampusNow => ({
  date,
  minutes: parseClock(clock),
  weekday: weekdayOf(date),
});

const line = (date: string, clock: string) => {
  const now = at(date, clock);
  return headline(statusAt(olinDiningHall(now), now), now);
};

// 2026-12-07 is a Monday. These follow the sign posted in the dining hall.
describe('Olin Dining Hall, from the posted hours', () => {
  it('names the meal being served and when it ends', () => {
    expect(line('2026-12-07', '08:00')).toBe('breakfast until 10:30am');
    expect(line('2026-12-07', '12:15')).toBe('lunch until 2pm');
    expect(line('2026-12-07', '18:00')).toBe('dinner until 8pm');
  });

  it('is closed between meals and says which meal is next', () => {
    expect(line('2026-12-07', '07:00')).toBe('closed until breakfast at 7:30am');
    expect(line('2026-12-07', '10:45')).toBe('closed until lunch at 11:30am');
    expect(line('2026-12-07', '15:00')).toBe('closed until dinner at 5pm');
  });

  it('treats the end of a meal as closed', () => {
    expect(line('2026-12-07', '10:30')).toBe('closed until lunch at 11:30am');
    expect(line('2026-12-07', '20:00')).toBe('closed until breakfast at 7:30am');
  });

  it('ends dinner at 7:30 on Friday and Saturday, 8:00 otherwise', () => {
    expect(line('2026-12-04', '19:15')).toBe('dinner until 7:30pm'); // Friday
    expect(line('2026-12-04', '19:45')).toBe('closed until continental breakfast at 7:30am');
    expect(line('2026-12-05', '19:45')).toBe('closed until continental breakfast at 7:30am'); // Saturday
    expect(line('2026-12-06', '19:45')).toBe('dinner until 8pm'); // Sunday
  });

  it('runs continental breakfast straight into brunch on weekends', () => {
    expect(line('2026-12-05', '09:00')).toBe('continental breakfast until 10:30am');
    expect(line('2026-12-05', '10:30')).toBe('brunch until 2pm');
    expect(line('2026-12-05', '14:00')).toBe('closed until dinner at 5pm');
  });

  it('has a short form for rows', () => {
    const open = at('2026-12-07', '18:00');
    expect(rowLine(statusAt(olinDiningHall(open), open), open)).toBe('until 8pm');
    const closed = at('2026-12-07', '21:00');
    expect(rowLine(statusAt(olinDiningHall(closed), closed), closed)).toBe('opens 7:30am');
  });

  it('lists three meals for today', () => {
    const now = at('2026-12-07', '12:00');
    expect(spansToday(olinDiningHall(now), now).map((span) => span.label)).toEqual([
      'breakfast',
      'lunch',
      'dinner',
    ]);
  });
});

describe('overrides', () => {
  const weekly = {
    sunday: [],
    monday: [{ meal: 'Lunch', start: '11:30', end: '14:00' }],
    tuesday: [],
    wednesday: [],
    thursday: [],
    friday: [],
    saturday: [],
  } satisfies RawWeekly;

  it('uses the weekday hours when there is no override', () => {
    expect(periodsOn('2026-12-07', { weekly, overrides: [] })).toEqual(weekly.monday);
  });

  it('closes a date that is marked closed', () => {
    const overrides = [{ date: '2026-12-07', closed: true }];
    expect(periodsOn('2026-12-07', { weekly, overrides })).toEqual([]);
    expect(periodsOn('2026-12-14', { weekly, overrides })).toEqual(weekly.monday);
  });

  it('swaps in special hours for one date', () => {
    const brunch = [{ meal: 'Brunch', start: '10:30', end: '14:00' }];
    const overrides = [{ date: '2026-12-07', periods: brunch }];
    expect(periodsOn('2026-12-07', { weekly, overrides })).toEqual(brunch);
  });
});

import { dayLine, hasHoursFor, headline, statusAt } from '../../lib/hours';
import { type CampusNow, parseClock, weekdayOf } from '../../lib/time';
import { hoursOn, lgrac, type RawGym, seasonOn } from '../gym';

const at = (date: string, clock: string): CampusNow => ({
  date,
  minutes: parseClock(clock),
  weekday: weekdayOf(date),
});

const line = (date: string, clock: string) => {
  const now = at(date, clock);
  return headline(statusAt(lgrac(now), now), now);
};

// RecFit's posted hours: school year Mon-Fri 6am-11pm, Sat-Sun 8am-10pm. Break Mon-Fri
// 6am-8pm, Sat-Sun 8am-1pm. Break runs from Sat 2026-12-19 (residence halls close) to Sat
// 2027-01-16, the day before they open for returning students.
describe('LGRAC seasons', () => {
  it('switches on the dates taken from the academic calendar', () => {
    expect(seasonOn('2026-12-18')?.name).toBe('fall term');
    expect(seasonOn('2026-12-19')?.name).toBe('winter break');
    expect(seasonOn('2027-01-16')?.name).toBe('winter break');
    expect(seasonOn('2027-01-17')?.name).toBe('spring term');
    expect(seasonOn('2027-05-07')?.name).toBe('spring term');
  });

  it('knows no season outside the dates it has', () => {
    expect(seasonOn('2026-08-28')).toBeUndefined();
    expect(seasonOn('2027-05-08')).toBeUndefined();
  });
});

describe('LGRAC hours', () => {
  it('runs 6am to 11pm on a school-year weekday', () => {
    // 2026-12-10 is a Thursday.
    expect(line('2026-12-10', '07:00')).toBe('open until 11pm');
    expect(line('2026-12-10', '05:00')).toBe('closed until 6am');
    expect(line('2026-12-10', '23:30')).toBe('closed until 6am');
  });

  it('opens at 8am with break hours the morning after the last exam', () => {
    // Fri 2026-12-18 closes at 11pm. Sat 2026-12-19 is break: 8am to 1pm.
    expect(line('2026-12-18', '23:00')).toBe('closed until 8am');
    expect(line('2026-12-19', '12:00')).toBe('open until 1pm');
    expect(line('2026-12-19', '14:00')).toBe('closed until 8am');
  });

  it('closes at 8pm on a break weekday', () => {
    // 2026-12-21 is a Monday.
    expect(line('2026-12-21', '19:00')).toBe('open until 8pm');
    expect(line('2026-12-21', '20:00')).toBe('closed until 6am');
  });

  it('goes back to school-year hours when residence halls open', () => {
    // Sun 2027-01-17: 8am to 10pm. The day before was break, 8am to 1pm.
    expect(line('2027-01-17', '21:00')).toBe('open until 10pm');
    const now = at('2027-01-17', '12:00');
    expect(dayLine(lgrac(now), '2027-01-16')).toBe('8am to 1pm');
    expect(dayLine(lgrac(now), '2027-01-17')).toBe('8am to 10pm');
  });

  it('says nothing about days past the last season', () => {
    // Fri 2027-05-07 is the last day with hours.
    expect(line('2027-05-07', '12:00')).toBe('open until 11pm');
    expect(line('2027-05-07', '23:30')).toBe('closed');
    const now = at('2027-05-08', '12:00');
    expect(hasHoursFor(lgrac(now), '2027-05-08')).toBe(false);
  });

  it('is in Webster Center, with a point to measure to', () => {
    const place = lgrac(at('2026-12-10', '12:00'));
    expect(place.spot?.name).toBe('Webster Center');
    expect(place.spot?.point).toBeDefined();
  });
});

describe('overrides', () => {
  const week = [{ start: '06:00', end: '23:00' }];
  const source: RawGym = {
    schedules: {
      school: {
        sunday: week,
        monday: week,
        tuesday: week,
        wednesday: week,
        thursday: week,
        friday: week,
        saturday: week,
      },
    },
    seasons: [{ from: '2026-12-01', to: '2026-12-31', schedule: 'school', name: 'test' }],
    overrides: [
      { date: '2026-12-25', closed: true },
      { date: '2026-12-26', hours: [{ start: '10:00', end: '14:00' }] },
      { date: '2027-01-02', hours: [{ start: '09:00', end: '12:00' }] },
    ],
  };

  it('uses the season when there is no override', () => {
    expect(hoursOn('2026-12-24', source)).toEqual(week);
  });

  it('closes a date marked closed', () => {
    expect(hoursOn('2026-12-25', source)).toEqual([]);
  });

  it('swaps in special hours, even outside every season', () => {
    expect(hoursOn('2026-12-26', source)).toEqual([{ start: '10:00', end: '14:00' }]);
    expect(hoursOn('2027-01-02', source)).toEqual([{ start: '09:00', end: '12:00' }]);
    expect(hoursOn('2027-01-03', source)).toBeUndefined();
  });

  it('shows the closed day as closed, and the next opening after it', () => {
    const now = at('2026-12-25', '12:00');
    expect(headline(statusAt(lgrac(now, source), now), now)).toBe('closed until 10am');
  });
});

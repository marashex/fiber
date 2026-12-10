import {
  addDays,
  campusNow,
  daysBetween,
  formatClock,
  longDate,
  parseClock,
  weekdayOf,
} from '../time';

describe('campusNow', () => {
  it('reads the clock in campus time during standard time', () => {
    // 06:15 UTC is 01:15 in Needham in December.
    expect(campusNow(new Date('2026-12-05T06:15:00Z'))).toEqual({
      date: '2026-12-05',
      minutes: 75,
      weekday: 6,
    });
  });

  it('reads the clock in campus time during daylight time', () => {
    // 03:30 UTC on July 1 is 23:30 on June 30 in Needham.
    expect(campusNow(new Date('2026-07-01T03:30:00Z'))).toEqual({
      date: '2026-06-30',
      minutes: 23 * 60 + 30,
      weekday: 2,
    });
  });

  it('calls midnight minute zero of the new day', () => {
    expect(campusNow(new Date('2026-12-05T05:00:00Z'))).toEqual({
      date: '2026-12-05',
      minutes: 0,
      weekday: 6,
    });
  });
});

describe('calendar math', () => {
  it('adds days across month, year and daylight saving boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-07', 1)).toBe('2026-03-08');
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09');
    expect(addDays('2026-11-01', -1)).toBe('2026-10-31');
  });

  it('counts days between dates', () => {
    expect(daysBetween('2026-12-05', '2026-12-05')).toBe(0);
    expect(daysBetween('2026-12-05', '2026-12-04')).toBe(-1);
    expect(daysBetween('2026-11-29', '2026-12-05')).toBe(6);
  });

  it('knows the weekday of a date', () => {
    expect(weekdayOf('2026-11-29')).toBe(0);
    expect(weekdayOf('2026-12-05')).toBe(6);
  });
});

describe('clock text', () => {
  it('parses 24 hour clock strings', () => {
    expect(parseClock('07:30')).toBe(450);
    expect(parseClock('00:00')).toBe(0);
    expect(parseClock('24:00')).toBe(1440);
  });

  it('writes times the way people say them', () => {
    expect(formatClock(450)).toBe('7:30am');
    expect(formatClock(20 * 60)).toBe('8pm');
    expect(formatClock(13 * 60 + 5)).toBe('1:05pm');
    expect(formatClock(12 * 60)).toBe('noon');
    expect(formatClock(12 * 60 + 30)).toBe('12:30pm');
    expect(formatClock(0)).toBe('midnight');
    expect(formatClock(30)).toBe('12:30am');
  });

  it('wraps times past midnight', () => {
    expect(formatClock(1440)).toBe('midnight');
    expect(formatClock(1440 + 120)).toBe('2am');
  });
});

describe('longDate', () => {
  it('names the weekday and the date', () => {
    // Dec 7, 2026 is a Monday, so Dec 10 is a Thursday and Jan 1, 2027 is a Friday.
    expect(longDate('2026-12-10')).toBe('thursday, Dec 10');
    expect(longDate('2027-01-01')).toBe('friday, Jan 1');
  });
});

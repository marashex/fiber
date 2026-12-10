import { type Place, rowLine, statusAt } from '../../lib/hours';
import { type CampusNow, parseClock, weekdayOf } from '../../lib/time';
import { type ApiWeek, babsonUsual, placesFromApi, placesFromSnapshot } from '../babson';
import week from '../__fixtures__/babson-week-2026-11-29.json';

// The fixture is a real weekly_schedule response for Babson, week of Sunday 2026-11-29,
// trimmed to the fields the app reads.
const places = placesFromApi([week as ApiWeek]);

const at = (date: string, clock: string): CampusNow => ({
  date,
  minutes: parseClock(clock),
  weekday: weekdayOf(date),
});

const find = (list: Place[], name: string) => {
  const place = list.find((candidate) => candidate.name === name);
  if (!place) throw new Error(`no place named ${name}`);
  return place;
};

const line = (name: string, date: string, clock: string, list: Place[] = places) => {
  const now = at(date, clock);
  return rowLine(statusAt(find(list, name), now), now);
};

describe('reading the Dine On Campus response', () => {
  it('keeps the 16 places to eat and drops the 7 buildings', () => {
    expect(places).toHaveLength(16);
    expect(places.map((place) => place.name)).not.toContain('Reynolds Campus Center');
    expect(places.every((place) => place.days.length === 7)).toBe(true);
  });

  it('agrees with the site at 1:15am on Saturday 2026-12-05: one place open, fifteen closed', () => {
    // Checked against the live site at that exact time.
    const now = at('2026-12-05', '01:15');
    const open = places.filter((place) => statusAt(place, now).open);
    expect(open.map((place) => place.name)).toEqual(['Baked Xpress']);
    expect(rowLine(statusAt(open[0], now), now)).toBe('open 24 hours');
  });

  it('handles ordinary daytime hours', () => {
    expect(line('Trim Dining Hall', '2026-12-03', '12:30')).toBe('until 9pm');
    expect(line('Trim Dining Hall', '2026-12-05', '07:00')).toBe('opens 8am');
    expect(line("Dunkin'", '2026-12-04', '18:00')).toBe('opens 8am');
  });

  it('handles a close at midnight', () => {
    expect(line("Roger's Pub & Grille", '2026-12-02', '23:00')).toBe('until midnight');
    expect(line("Market at Rey's", '2026-11-30', '23:59')).toBe('until midnight');
    expect(line("Market at Rey's", '2026-12-01', '00:00')).toBe('opens 7:30am');
  });

  it('handles a close after midnight', () => {
    // Sal's Pizza is 11am to 2am on Wednesday and Thursday.
    expect(line("Sal's Pizza", '2026-12-03', '23:30')).toBe('until 2am');
    expect(line("Sal's Pizza", '2026-12-04', '01:00')).toBe('until 2am');
    expect(line("Sal's Pizza", '2026-12-04', '02:00')).toBe('opens 11am');
  });

  it('names the day when the next opening is more than a day away', () => {
    // Roger's is closed Sunday to Tuesday and opens Wednesday at 4:30pm.
    expect(line("Roger's Pub & Grille", '2026-12-01', '12:00')).toBe('opens Wed 4:30pm');
    expect(line("Roger's Pub & Grille", '2026-12-02', '12:00')).toBe('opens 4:30pm');
  });

  it('just says closed when no later opening is in the data', () => {
    // Saturday is the last day of the response and Village Coffee House is closed on it.
    expect(line('Village Coffee House', '2026-12-05', '12:00')).toBe('closed');
  });

  it('ignores junk without throwing', () => {
    expect(placesFromApi([{}, { theLocations: [] }])).toEqual([]);
    const odd = { theLocations: [{ id: 'x', name: 'Odd', week: [{ date: 'not a date' }] }] };
    expect(placesFromApi([odd])).toEqual([{ id: 'x', name: 'Odd', campus: 'babson', days: [] }]);
  });
});

describe('the bundled usual hours', () => {
  it('covers the same 16 places', () => {
    const usual = placesFromSnapshot(at('2026-12-05', '12:00'));
    expect(usual.map((place) => place.name).sort()).toEqual(
      places.map((place) => place.name).sort()
    );
  });

  it('gives the same answers as the live data it was captured from', () => {
    const checks: [string, string, string][] = [
      ['Trim Dining Hall', '2026-12-03', '12:30'],
      ["Sal's Pizza", '2026-12-04', '01:00'],
      ["Roger's Pub & Grille", '2026-12-02', '23:00'],
      ['Baked Xpress', '2026-12-02', '01:15'],
      ['Smoothie Lab', '2026-12-02', '15:59'],
      ['Smoothie Lab', '2026-12-02', '16:00'],
    ];
    for (const [name, date, clock] of checks) {
      const usual = placesFromSnapshot(at(date, clock));
      expect(line(name, date, clock, usual)).toBe(line(name, date, clock));
    }
  });

  it('knows what comes after Saturday, which one week of live data does not', () => {
    // Baked Xpress is open around the clock Monday to Saturday and closed on Sunday.
    // One week of live data ends on Saturday, so at 1:15am it cannot name a closing time.
    expect(line('Baked Xpress', '2026-12-05', '01:15')).toBe('open 24 hours');
    // The usual hours know Sunday is closed. On Saturdays the app loads next week for the same reason.
    const usual = placesFromSnapshot(at('2026-12-05', '01:15'));
    expect(line('Baked Xpress', '2026-12-05', '01:15', usual)).toBe('until midnight');
  });

  it('can always find the next opening, because it repeats every week', () => {
    // The live data ran out on Saturday. The usual hours carry on to Sunday at 4pm.
    const usual = placesFromSnapshot(at('2026-12-05', '12:00'));
    expect(line('Village Coffee House', '2026-12-05', '12:00', usual)).toBe('opens Sun 4pm');
  });
});

describe('what the website shows for Babson', () => {
  it('is always the saved usual hours, with the date they were saved', () => {
    const now: CampusNow = {
      date: '2026-12-10',
      minutes: parseClock('12:00'),
      weekday: weekdayOf('2026-12-10'),
    };
    const result = babsonUsual(now);
    expect(result.source).toBe('usual');
    expect(result.savedOn).toBe('2026-12-05');
    expect(result.places.length).toBeGreaterThan(0);
  });
});

import { type Day, dayLine, headline, type Place, statusAt } from '../../lib/hours';
import { type CampusNow, parseClock, weekdayOf } from '../../lib/time';
import grid from '../__fixtures__/libcal-horn-2026-11-29.json';
import {
  daysFromLibCal,
  daysFromSaved,
  hornFromLibCal,
  hornFromSaved,
  joinMidnightChains,
  type LibCalGrid,
  loadHorn,
  olinLibrary,
  parseLibCalClock,
} from '../libraries';

// The fixture is Babson's LibCal feed for the four weeks from Sunday 2026-11-29, in the
// feed's own shape, rebuilt from the hours it returned on 2026-12-05. It runs through finals.
const feed = grid as LibCalGrid;
const days = hornFromLibCal(feed);
const horn: Place = { id: 'horn-library', name: 'Horn Library', campus: 'babson', days };

const at = (date: string, clock: string): CampusNow => ({
  date,
  minutes: parseClock(clock),
  weekday: weekdayOf(date),
});

const line = (date: string, clock: string, place: Place = horn) => {
  const now = at(date, clock);
  return headline(statusAt(place, now), now);
};

const spansOn = (date: string, list: Day[] = days) => list.find((day) => day.date === date)?.spans;

describe('reading LibCal clock times', () => {
  it('reads the forms the feed uses', () => {
    expect(parseLibCalClock('7:30am')).toBe(450);
    expect(parseLibCalClock('2am')).toBe(120);
    expect(parseLibCalClock('11pm')).toBe(1380);
    expect(parseLibCalClock('12:15 PM')).toBe(735);
  });

  it('knows 12am is midnight and 12pm is noon', () => {
    expect(parseLibCalClock('12am')).toBe(0);
    expect(parseLibCalClock('12pm')).toBe(720);
  });

  it('gives up on anything that is not a clock time', () => {
    expect(parseLibCalClock('noon')).toBeUndefined();
    expect(parseLibCalClock('13pm')).toBeUndefined();
    expect(parseLibCalClock(undefined)).toBeUndefined();
  });
});

describe('reading the LibCal feed', () => {
  it('picks Horn Library and gets all 28 days', () => {
    expect(days).toHaveLength(28);
    expect(days[0].date).toBe('2026-11-29');
    expect(days[27].date).toBe('2026-12-26');
  });

  it('leaves out days the feed has no hours for, like the research help desk', () => {
    const helpDesk = feed.locations?.find((location) => location.category === 'department');
    expect(helpDesk).toBeDefined();
    expect(daysFromLibCal(helpDesk ?? {})).toEqual([]);
  });

  it('reads ordinary days, late closes, 24 hours and closed', () => {
    expect(spansOn('2026-12-04')).toEqual([{ start: 450, end: 1260 }]); // 7:30am to 9pm
    expect(spansOn('2026-11-29')).toEqual([{ start: 720, end: 1560 }]); // 12pm to 2am
    expect(spansOn('2026-12-07')).toEqual([{ start: 120, end: 1560 }]); // 2am to 2am
    expect(spansOn('2026-12-11')).toEqual([{ start: 120, end: 1440 }]); // 2am to 12am
    expect(spansOn('2026-12-12')).toEqual([{ start: 0, end: 1440 }]); // 24 hours
    expect(spansOn('2026-12-18')).toEqual([{ start: 0, end: 1260 }]); // 12am to 9pm
    expect(spansOn('2026-12-20')).toEqual([]); // closed
  });

  it('reads "12am to 2am" in the middle of a finals chain as running to 2am the next day', () => {
    // Sunday 12-13 says 12am to 2am, and Monday 12-14 opens at 2am.
    expect(spansOn('2026-12-13')).toEqual([{ start: 0, end: 1560 }]);
  });

  it('ignores junk without throwing', () => {
    expect(hornFromLibCal({})).toEqual([]);
    expect(hornFromLibCal({ locations: [{ lid: 10703 }] })).toEqual([]);
    const odd = { weeks: [{ Monday: { date: 'not a date' }, Tuesday: { date: '2026-12-08' } }] };
    expect(daysFromLibCal(odd)).toEqual([]);
  });
});

describe('joinMidnightChains', () => {
  it('leaves a real early-morning tail alone when the next day opens later', () => {
    const tail: Day[] = [
      { date: '2026-12-13', spans: [{ start: 0, end: 120 }] },
      { date: '2026-12-14', spans: [{ start: 450, end: 1560 }] },
    ];
    expect(joinMidnightChains(tail)).toEqual(tail);
  });

  it('leaves a day alone when it has other hours too', () => {
    const twoStretches: Day[] = [
      {
        date: '2026-12-13',
        spans: [
          { start: 0, end: 120 },
          { start: 600, end: 1320 },
        ],
      },
      { date: '2026-12-14', spans: [{ start: 120, end: 1560 }] },
    ];
    expect(joinMidnightChains(twoStretches)).toEqual(twoStretches);
  });

  it('leaves a midnight start alone when it ends later than early morning', () => {
    const longDay: Day[] = [
      { date: '2026-12-13', spans: [{ start: 0, end: 1020 }] },
      { date: '2026-12-14', spans: [{ start: 1020, end: 1320 }] },
    ];
    expect(joinMidnightChains(longDay)).toEqual(longDay);
  });
});

// 2026-12-05 is a Saturday. Finals run the library around the clock from Sunday 12-06 at
// 10am to Friday 12-18 at 9pm.
describe('Horn Library through finals', () => {
  it('keeps ordinary hours on the Saturday before', () => {
    expect(line('2026-12-05', '15:00')).toBe('open until 9pm');
    expect(line('2026-12-05', '21:00')).toBe('closed until 10am');
  });

  it('opens Sunday at 10am and then does not close for twelve days', () => {
    expect(line('2026-12-06', '09:59')).toBe('closed until 10am');
    expect(line('2026-12-06', '10:00')).toBe('open 24 hours');
    expect(line('2026-12-09', '03:00')).toBe('open 24 hours');
    expect(line('2026-12-13', '15:00')).toBe('open 24 hours'); // the "12am to 2am" Sunday
  });

  it('names the closing time once it is under a day away', () => {
    expect(line('2026-12-17', '20:00')).toBe('open 24 hours'); // 25 hours left
    expect(line('2026-12-17', '21:30')).toBe('open until 9pm'); // 23.5 hours left
    expect(line('2026-12-18', '20:59')).toBe('open until 9pm');
    expect(line('2026-12-18', '21:00')).toBe('closed until 10am');
  });

  it('names the day when it reopens after a closed Sunday', () => {
    expect(line('2026-12-19', '18:00')).toBe('closed until Mon\u00A08:30am');
  });

  it('writes each day the way a person would say it', () => {
    expect(dayLine(horn, '2026-12-05')).toBe('10am to 9pm');
    expect(dayLine(horn, '2026-12-06')).toBe('10am to 2am');
    expect(dayLine(horn, '2026-12-07')).toBe('all day');
    expect(dayLine(horn, '2026-12-11')).toBe('all day');
    expect(dayLine(horn, '2026-12-12')).toBe('all day');
    expect(dayLine(horn, '2026-12-13')).toBe('all day');
    expect(dayLine(horn, '2026-12-18')).toBe('midnight to 9pm');
    expect(dayLine(horn, '2026-12-19')).toBe('10am to 6pm');
    expect(dayLine(horn, '2026-12-20')).toBe('closed');
  });
});

describe('the saved calendar', () => {
  const saved = hornFromSaved();

  it('covers every date from the capture through June', () => {
    expect(saved.days).toHaveLength(210);
    expect(saved.days[0].date).toBe('2026-11-29');
    expect(saved.days[209].date).toBe('2027-06-26');
  });

  it('agrees with the live feed it was captured from', () => {
    for (const day of days) {
      expect(spansOn(day.date, saved.days)).toEqual(day.spans);
    }
  });

  it('can see past the winter break, which four weeks of feed cannot', () => {
    // Wednesday 12-23: closed until Monday 1-4.
    expect(line('2026-12-23', '12:00')).toBe('closed');
    expect(line('2026-12-23', '12:00', saved)).toBe('closed until Jan\u00A04\u00A08:30am');
  });

  it('keeps a day with two stretches as two stretches', () => {
    // Monday 2027-02-01: 12am to 2am, then 7:30am to 2am.
    expect(spansOn('2027-02-01', saved.days)).toEqual([
      { start: 0, end: 120 },
      { start: 450, end: 1560 },
    ]);
  });

  it('joins the spring finals chain the same way', () => {
    expect(spansOn('2027-05-02', saved.days)).toEqual([{ start: 0, end: 1560 }]);
    expect(line('2027-05-02', '15:00', saved)).toBe('open 24 hours');
  });

  it('skips entries it cannot read', () => {
    const read = daysFromSaved({
      '2026-01-01': 'by appointment',
      nope: '10am-9pm',
      '2026-01-02': '10am-9pm',
      '2026-01-03': '10am-late',
    });
    expect(read).toEqual([{ date: '2026-01-02', spans: [{ start: 600, end: 1260 }] }]);
  });

  it('is at Babson, with a point to measure to', () => {
    expect(saved.spot?.name).toBe('Babson');
    expect(saved.spot?.point).toBeDefined();
  });
});

describe('Olin Library', () => {
  it('is always open', () => {
    const library = olinLibrary(at('2026-12-07', '03:00'));
    expect(line('2026-12-07', '03:00', library)).toBe('open 24 hours');
    expect(line('2026-12-07', '14:00', olinLibrary(at('2026-12-07', '14:00')))).toBe(
      'open 24 hours'
    );
    expect(library.spot?.name).toBe('Milas Hall');
  });
});

// loadHorn remembers a good answer for the rest of that campus date, so each test here
// uses a date of its own.
describe('loading Horn Library', () => {
  const realFetch = globalThis.fetch;
  const answer = (body: unknown) =>
    jest.fn(async () => ({ ok: true, status: 200, json: async () => body }) as unknown as Response);

  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it('uses the live feed when it answers', async () => {
    globalThis.fetch = answer(feed);
    const result = await loadHorn(at('2026-12-05', '15:00'));
    expect(result.source).toBe('live');
    expect(result.loadedAt).toBeDefined();
    expect(result.place.days).toHaveLength(28);
  });

  it('falls back to the saved calendar when the feed cannot be reached', async () => {
    globalThis.fetch = jest.fn(async () => {
      throw new Error('offline');
    });
    const result = await loadHorn(at('2026-12-08', '15:00'));
    expect(result.source).toBe('saved');
    expect(result.savedOn).toBe('2026-12-05');
    expect(result.place.days).toHaveLength(210);
  });

  it('falls back when the feed answers badly', async () => {
    globalThis.fetch = jest.fn(async () => ({ ok: false, status: 503 }) as unknown as Response);
    expect((await loadHorn(at('2026-12-09', '15:00'))).source).toBe('saved');
    globalThis.fetch = answer({ unexpected: true });
    expect((await loadHorn(at('2026-12-10', '15:00'))).source).toBe('saved');
  });

  it('falls back when the feed answers but has nothing for today', async () => {
    globalThis.fetch = answer(feed);
    const result = await loadHorn(at('2027-03-01', '15:00'));
    expect(result.source).toBe('saved');
  });

  it('borrows last night from the saved calendar when the feed starts today', async () => {
    // On a Sunday the feed starts with that Sunday.
    const fromSunday = {
      locations: (feed.locations ?? []).map((location) => ({
        ...location,
        weeks: location.weeks?.slice(1),
      })),
    };
    globalThis.fetch = answer(fromSunday);
    const result = await loadHorn(at('2026-12-06', '01:00'));
    expect(result.source).toBe('live');
    expect(result.place.days[0].date).toBe('2026-12-05');
    expect(result.place.days[1].date).toBe('2026-12-06');
  });

  it('keeps showing a good live answer from today when a later try fails', async () => {
    const start = Date.now();
    const clock = jest.spyOn(Date, 'now').mockReturnValue(start);
    try {
      globalThis.fetch = answer(feed);
      expect((await loadHorn(at('2026-12-11', '09:00'))).source).toBe('live');

      // A minute later, a pull-to-refresh that cannot get through.
      clock.mockReturnValue(start + 60_000);
      const offline = jest.fn(async () => {
        throw new Error('offline');
      });
      globalThis.fetch = offline;
      const second = await loadHorn(at('2026-12-11', '09:01'), { force: true });
      expect(offline).toHaveBeenCalledTimes(1);
      expect(second.source).toBe('live');
      expect(second.loadedAt).toBe(start);
    } finally {
      clock.mockRestore();
    }
  });

  it('does not ask again within half a minute, even on pull-to-refresh', async () => {
    const start = Date.now();
    const clock = jest.spyOn(Date, 'now').mockReturnValue(start);
    try {
      const online = answer(feed);
      globalThis.fetch = online;
      await loadHorn(at('2026-12-14', '09:00'));
      clock.mockReturnValue(start + 10_000);
      await loadHorn(at('2026-12-14', '09:00'), { force: true });
      expect(online).toHaveBeenCalledTimes(1);
      clock.mockReturnValue(start + 31_000);
      await loadHorn(at('2026-12-14', '09:00'), { force: true });
      expect(online).toHaveBeenCalledTimes(2);
    } finally {
      clock.mockRestore();
    }
  });
});

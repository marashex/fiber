// Tests for the extension's sheet reader and the cleaned copy it publishes for the site.
// The reader works in the computer's own time, so the clock is pinned to a local time.
const { clock, minutes, toFeed, toTrainings } = require('../lib.js');

// Monday Dec 14 2026, 11am. Set before the describe blocks run, since they read sheets as they load.
jest.useFakeTimers({ now: new Date(2026, 11, 14, 11, 0) });
afterAll(() => jest.useRealTimers());

const tab = (rows) => Object.assign(rows, { links: {} });

describe('reading times', () => {
  it('reads clock times', () => {
    expect(clock('2pm')).toBe(840);
    expect(clock('2:30 PM')).toBe(870);
    expect(clock('12am')).toBe(0);
  });

  it('reads a cell of 1 as a whole day, but the 1 in a range as 1pm', () => {
    expect(minutes('1')).toBe(1440);
    expect(minutes('0.5')).toBe(720);
    expect(clock('1')).toBe(60);
  });
});

describe('a tab with a spots column', () => {
  const rows = tab([
    ['Date', 'Time', 'Trainer', 'Spots left'],
    ['Dec 14', '10am', 'Sam', '2'],
    ['Dec 15', '2pm-4pm', 'Sam', '3'],
    ['Dec 16', '1-3pm', 'Ana', '0'],
    ['Dec 17', '11am', 'Ana', 'full'],
  ]);
  const trainings = toTrainings(rows, {}, 'Laser cutter');

  it('drops times that have passed', () => {
    // Dec 14 at 10am was an hour ago.
    expect(trainings.meta.past).toBe(1);
    expect(trainings.map((t) => t.day)).toEqual(['2026-12-15', '2026-12-16', '2026-12-17']);
  });

  it('reads "1-3pm" as 1pm to 3pm', () => {
    expect(trainings.map((t) => [t.sm, t.em])).toEqual([
      [840, 960],
      [780, 900],
      [660, null],
    ]);
  });

  it('gives spots as a number when the sheet has one', () => {
    expect(trainings.map((t) => [t.spots, t.open])).toEqual([
      [3, true],
      [0, false],
      [null, false],
    ]);
  });
});

describe('a tab with one sign-up column per person', () => {
  const trainings = toTrainings(
    tab([
      ['Date', 'Time', 'Student 1', 'Student 2'],
      ['12/15', '2:00 PM', 'Jo', ''],
      ['12/16', '2:00 PM', 'Jo', 'Al'],
      ['', '4:00 PM', '', ''],
    ]),
    {},
    'Mill'
  );

  it('counts empty sign-up cells as open spots', () => {
    expect(trainings.map((t) => [t.day, t.sm, t.spots, t.open])).toEqual([
      ['2026-12-15', 840, 1, true],
      // The row with only a time belongs to the date above it.
      ['2026-12-16', 840, 0, false],
      ['2026-12-16', 960, 2, true],
    ]);
  });
});

describe('Excel date numbers', () => {
  it('reads the date and the time of day from one number', () => {
    // Excel's 46023 is 2026-01-01, and Dec 15 is 348 days later. 0.58333 of a day is 2pm.
    const trainings = toTrainings(
      tab([
        ['Date', 'Trainer', 'Spots'],
        ['46371.583333333336', 'Sam', '2'],
      ]),
      {},
      'Welding'
    );
    expect(trainings.map((t) => [t.day, t.sm, t.spots])).toEqual([['2026-12-15', 840, 2]]);
  });
});

describe('the cleaned copy for the site', () => {
  const feedFor = (name, rows) => {
    const trainings = toTrainings(tab(rows), {}, name);
    return toFeed(trainings, { [name]: trainings.meta }, Date.UTC(2026, 11, 14, 16), 0);
  };

  it('keeps times, spots and the trainer', () => {
    const feed = feedFor('Laser cutter', [
      ['Date', 'Time', 'Trainer', 'Spots left'],
      ['Dec 15', '2pm-4pm', 'Sam', '3'],
    ]);
    expect(feed.version).toBe(1);
    expect(feed.checkedAt).toBe('2026-12-14T16:00:00.000Z');
    expect(feed.tabs).toEqual([
      {
        name: 'Laser cutter',
        hasDates: true,
        materials: '',
        info: [],
        trainings: [
          {
            key: 'Laser cutter|Laser cutter|Sam|2026-12-15|2pm-4pm',
            type: 'Laser cutter',
            who: 'Sam',
            date: '2026-12-15',
            start: 840,
            end: 960,
            timeText: '2pm-4pm',
            spots: 3,
            availText: '3',
            open: true,
          },
        ],
      },
    ]);
  });

  it('never carries sign-up names', () => {
    const feed = feedFor('Mill', [
      ['Date', 'Time', 'Name', 'Student 1', 'Student 2'],
      ['12/15', '2:00 PM', 'Robin', 'Jo', ''],
      ['Waitlist:', 'Casey', '', '', ''],
    ]);
    const text = JSON.stringify(feed);
    for (const name of ['Robin', 'Jo', 'Casey']) expect(text).not.toContain(name);
    expect(feed.tabs[0].trainings.map((t) => [t.who, t.spots])).toEqual([['', 1]]);
  });

  it('drops links that are not web links', () => {
    const rows = tab([
      ['Shop basics, read before you come in'],
      ['', 'Intro'],
      ['Guide', 'read this'],
    ]);
    rows.links['2,1'] = 'javascript:alert(1)';
    const trainings = toTrainings(rows, {}, 'About');
    const feed = toFeed(trainings, { About: trainings.meta }, 0, 0);
    expect(feed.tabs[0].hasDates).toBe(false);
    expect(feed.tabs[0].info).toEqual([
      {
        type: '',
        lines: [{ text: 'Shop basics, read before you come in', url: '' }],
        materials: '',
      },
      { type: 'Intro', lines: [{ text: 'Guide: read this', url: '' }], materials: '' },
    ]);
  });
});

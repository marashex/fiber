import { readDate, readShopTab, readTime } from '../trainings';
import { type CampusNow, parseClock, weekdayOf } from '../time';
import type { SheetTab } from '../xlsx';

const at = (date: string, clock: string): CampusNow => ({
  date,
  minutes: parseClock(clock),
  weekday: weekdayOf(date),
});

const tab = (name: string, rows: string[][], links: Record<string, string> = {}): SheetTab => ({
  name,
  rows,
  links,
});

// 2026-12-14 is a Monday.
const monday11am = at('2026-12-14', '11:00');

describe('reading a date from a sheet cell', () => {
  it('takes month names, with or without a weekday and a suffix', () => {
    expect(readDate('Dec 15', '2026-12-14')).toBe('2026-12-15');
    expect(readDate('Tue, Dec 15th', '2026-12-14')).toBe('2026-12-15');
    expect(readDate('Sept 3', '2026-08-01')).toBe('2026-09-03');
  });

  it('takes month/day numbers', () => {
    expect(readDate('12/15', '2026-12-14')).toBe('2026-12-15');
    expect(readDate('1/5/27', '2026-12-14')).toBe('2027-01-05');
  });

  it('keeps a year that is written down', () => {
    expect(readDate('Dec 15, 2025', '2026-12-14')).toBe('2025-12-15');
  });

  it('puts a yearless date more than 120 days back into next year', () => {
    // Jan 5 2026 is 343 days before Dec 14 2026.
    expect(readDate('Jan 5', '2026-12-14')).toBe('2027-01-05');
    // Sep 1 2026 is 104 days before, so it stays this year.
    expect(readDate('Sep 1', '2026-12-14')).toBe('2026-09-01');
  });

  it('refuses things that are not dates', () => {
    expect(readDate('Laser cutter', '2026-12-14')).toBeNull();
    expect(readDate('13/40', '2026-12-14')).toBeNull();
  });
});

describe('reading a time', () => {
  it('reads am and pm', () => {
    expect(readTime('2pm')).toBe(840);
    expect(readTime('2:30 PM')).toBe(870);
    expect(readTime('12am')).toBe(0);
    expect(readTime('12pm')).toBe(720);
  });

  it('reads a 24 hour clock and an Excel day fraction', () => {
    expect(readTime('14:30')).toBe(870);
    expect(readTime('0.5')).toBe(720);
  });
});

describe('a tab with a spots column', () => {
  const shop = readShopTab(
    tab('Laser cutter', [
      ['Date', 'Time', 'Trainer', 'Spots left'],
      ['Dec 14', '10am', 'Sam', '2'],
      ['Dec 15', '2pm-4pm', 'Sam', '3'],
      ['Dec 16', '1-3pm', 'Ana', '0'],
      ['Dec 17', '11am', 'Ana', 'full'],
      ['Dec 13', '5pm', 'Ana', '1'],
    ]),
    monday11am
  );

  it('drops times that have passed', () => {
    // Dec 14 at 10am is an hour ago, and Dec 13 was yesterday.
    expect(shop.past).toBe(2);
    expect(shop.trainings.map((t) => t.date)).toEqual(['2026-12-15', '2026-12-16', '2026-12-17']);
  });

  it('reads the time range, carrying the pm to the start', () => {
    const [dec15, dec16, dec17] = shop.trainings;
    expect([dec15.start, dec15.end]).toEqual([840, 960]);
    // "1-3pm" is 1pm to 3pm.
    expect([dec16.start, dec16.end]).toEqual([780, 900]);
    expect([dec17.start, dec17.end]).toEqual([660, null]);
  });

  it('reads spots as a number, and words like "full" as closed', () => {
    const [dec15, dec16, dec17] = shop.trainings;
    expect([dec15.spots, dec15.open]).toEqual([3, true]);
    expect([dec16.spots, dec16.open]).toEqual([0, false]);
    expect([dec17.spots, dec17.open, dec17.availText]).toEqual([null, false, 'full']);
  });

  it('takes the trainer from the trainer column and the type from the tab', () => {
    const [dec15] = shop.trainings;
    expect(dec15.who).toBe('Sam');
    expect(dec15.type).toBe('Laser cutter');
    expect(dec15.key).toBe('Laser cutter|Laser cutter|Sam|2026-12-15|2pm-4pm');
  });

  it('keeps a time later today', () => {
    const later = readShopTab(
      tab('Lathe', [
        ['Date', 'Time', 'Spots'],
        ['Dec 14', '3pm', '1'],
      ]),
      monday11am
    );
    expect(later.trainings.map((t) => t.start)).toEqual([900]);
  });
});

describe('a tab with one sign-up column per person', () => {
  const shop = readShopTab(
    tab('Mill', [
      ['Date', 'Time', 'Student 1', 'Student 2'],
      ['12/15', '2:00 PM', 'Jo', ''],
      ['12/16', '2:00 PM', 'Jo', 'Al'],
      ['', '4:00 PM', '', ''],
    ]),
    monday11am
  );

  it('counts empty sign-up cells as open spots', () => {
    expect(shop.trainings.map((t) => [t.date, t.start, t.spots, t.open])).toEqual([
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
    const shop = readShopTab(
      tab('Welding', [
        ['Date', 'Trainer', 'Spots'],
        ['46371.583333333336', 'Sam', '2'],
      ]),
      monday11am
    );
    expect(shop.trainings.map((t) => [t.date, t.start, t.spots])).toEqual([['2026-12-15', 840, 2]]);
  });
});

describe('a tab with only descriptions', () => {
  const shop = readShopTab(
    tab(
      'About',
      [
        ['Laser cutter training overview'],
        ['', 'Intro', 'Advanced'],
        ['Length:', '1 hour', '2 hours'],
        ['Materials', 'Safety glasses', ''],
        ['Sheet', 'https://example.com/sheet', ''],
      ],
      { '3,1': 'https://example.com/materials', '3,2': 'javascript:alert(1)' }
    ),
    monday11am
  );

  it('has no trainings and says it found no dates', () => {
    expect(shop.trainings).toEqual([]);
    expect(shop.hasDates).toBe(false);
  });

  it('groups the description rows under each training type', () => {
    expect(shop.info).toEqual([
      { type: '', lines: [{ text: 'Laser cutter training overview', url: '' }], materials: '' },
      {
        type: 'Intro',
        lines: [
          { text: 'Length: 1 hour', url: '' },
          { text: 'Materials: Safety glasses', url: 'https://example.com/materials' },
        ],
        materials: 'https://example.com/materials',
      },
      { type: 'Advanced', lines: [{ text: 'Length: 2 hours', url: '' }], materials: '' },
    ]);
  });

  it('takes the first link on a materials row for the whole tab, and drops non-web links', () => {
    expect(shop.materials).toBe('https://example.com/materials');
  });
});

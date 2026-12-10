import { minutesSince, readFeed, type Training, upcoming } from '../trainings';
import { type CampusNow, parseClock, weekdayOf } from '../time';

const at = (date: string, clock: string): CampusNow => ({
  date,
  minutes: parseClock(clock),
  weekday: weekdayOf(date),
});

const feed = {
  version: 1,
  checkedAt: '2026-12-14T16:00:00.000Z',
  changedAt: '2026-12-14T15:30:00.000Z',
  tabs: [
    {
      name: 'Laser cutter',
      hasDates: true,
      materials: 'https://example.com/materials',
      info: [
        {
          type: 'Intro',
          lines: [
            { text: 'Length: 1 hour', url: '' },
            { text: 'Guide', url: 'javascript:alert(1)' },
          ],
          materials: '',
        },
      ],
      trainings: [
        {
          key: 'k2',
          type: 'Laser cutter',
          who: 'Sam',
          date: '2026-12-16',
          start: 780,
          end: 900,
          timeText: '1-3pm',
          spots: 0,
          availText: '0',
          open: false,
        },
        {
          key: 'k1',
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
        { key: 'bad', date: 'Dec 17' },
      ],
    },
    { name: '', trainings: [] },
  ],
};

describe('reading the published copy', () => {
  const read = readFeed(feed);

  it('reads the times as epoch ms', () => {
    expect(read?.checkedAt).toBe(Date.UTC(2026, 11, 14, 16));
    expect(read?.changedAt).toBe(Date.UTC(2026, 11, 14, 15, 30));
  });

  it('sorts times soonest first and drops ones without a proper date', () => {
    expect(read?.tabs[0].trainings.map((t) => t.key)).toEqual(['k1', 'k2']);
  });

  it('fills in the tab and keeps the fields', () => {
    expect(read?.tabs[0].trainings[0]).toEqual({
      key: 'k1',
      tab: 'Laser cutter',
      type: 'Laser cutter',
      who: 'Sam',
      date: '2026-12-15',
      start: 840,
      end: 960,
      timeText: '2pm-4pm',
      spots: 3,
      availText: '3',
      open: true,
    });
  });

  it('drops tabs without a name and links that are not web links', () => {
    expect(read?.tabs.map((t) => t.name)).toEqual(['Laser cutter']);
    expect(read?.tabs[0].materials).toBe('https://example.com/materials');
    expect(read?.tabs[0].info[0].lines).toEqual([
      { text: 'Length: 1 hour', url: '' },
      { text: 'Guide', url: '' },
    ]);
  });

  it('refuses anything that is not version 1 of the feed', () => {
    expect(readFeed(null)).toBeNull();
    expect(readFeed('<html>')).toBeNull();
    expect(readFeed({ ...feed, version: 2 })).toBeNull();
    expect(readFeed({ ...feed, checkedAt: 'yesterday' })).toBeNull();
  });
});

describe('what is still upcoming', () => {
  const training = (date: string, start: number | null): Training => ({
    key: `${date}-${start}`,
    tab: 'Mill',
    type: 'Mill',
    who: '',
    date,
    start,
    end: null,
    timeText: '',
    spots: 1,
    availText: '1',
    open: true,
  });
  const list = [
    training('2026-12-13', 900),
    training('2026-12-14', 600),
    training('2026-12-14', 660),
    training('2026-12-14', null),
    training('2026-12-15', 540),
  ];

  it('keeps times from now on, and undated-time rows until their day ends', () => {
    // 11am on Dec 14: the 10am time has started, the 11am one starts now.
    expect(upcoming(list, at('2026-12-14', '11:00')).map((t) => t.key)).toEqual([
      '2026-12-14-660',
      '2026-12-14-null',
      '2026-12-15-540',
    ]);
  });
});

describe('how long ago the sheet was checked', () => {
  it('counts across midnight', () => {
    // 11:30pm Dec 13 to 12:15am Dec 14 is 45 minutes.
    expect(minutesSince(at('2026-12-13', '23:30'), at('2026-12-14', '00:15'))).toBe(45);
    expect(minutesSince(at('2026-12-14', '10:00'), at('2026-12-14', '11:15'))).toBe(75);
  });
});

import { bow } from '../../sources/bow';
import {
  boardAt,
  caveatsOn,
  shuttleHeadline,
  type Timetable,
  tripStartsOn,
  unbrokenRuns,
} from '../shuttle';
import { type CampusNow, formatClock, parseClock, weekdayOf } from '../time';

const at = (date: string, clock: string): CampusNow => ({
  date,
  minutes: parseClock(clock),
  weekday: weekdayOf(date),
});

const line = (stop: string, date: string, clock: string) => {
  const now = at(date, clock);
  return shuttleHeadline(boardAt(stop, now, bow), now);
};

// 2026-12-07 is a Monday. These follow the BOW timetable in data/bow-shuttle.json.
describe('which trips run on which days', () => {
  it('runs 23 trips on a weekday, 7:40am to 9:10pm from Wellesley', () => {
    const monday = tripStartsOn('2026-12-07', bow);
    expect(monday).toHaveLength(23);
    expect(formatClock(monday[0])).toBe('7:40am');
    expect(formatClock(monday[22])).toBe('9:10pm');
  });

  it('adds three late trips on Tuesday and Thursday only', () => {
    for (const date of ['2026-12-08', '2026-12-10']) {
      const starts = tripStartsOn(date, bow);
      expect(starts).toHaveLength(26);
      expect(starts.slice(-3).map(formatClock)).toEqual(['9:40pm', '10:10pm', '10:40pm']);
    }
    expect(tripStartsOn('2026-12-09', bow)).toHaveLength(23); // Wednesday
    expect(tripStartsOn('2026-12-11', bow)).toHaveLength(23); // Friday
  });

  it('runs 16 trips on Saturday, 3:10pm to 11:40pm, and none on Sunday', () => {
    const saturday = tripStartsOn('2026-12-12', bow);
    expect(saturday).toHaveLength(16);
    expect(formatClock(saturday[0])).toBe('3:10pm');
    expect(formatClock(saturday[15])).toBe('11:40pm');
    expect(tripStartsOn('2026-12-13', bow)).toEqual([]);
  });
});

describe('what to warn riders about', () => {
  it('says nothing on days when every time comes from the current timetable', () => {
    expect(caveatsOn('2026-12-07', bow)).toEqual([]); // Monday
    expect(caveatsOn('2026-12-11', bow)).toEqual([]); // Friday
    expect(caveatsOn('2026-12-13', bow)).toEqual([]); // Sunday
  });

  it('flags the late trips on the two nights they run', () => {
    for (const date of ['2026-12-08', '2026-12-10']) {
      expect(caveatsOn(date, bow)).toHaveLength(1);
      expect(caveatsOn(date, bow)[0]).toMatch(/tuesdays and thursdays only/);
    }
  });

  it('flags Saturday, whose trip times come from an older timetable', () => {
    expect(caveatsOn('2026-12-12', bow)).toHaveLength(1);
    expect(caveatsOn('2026-12-12', bow)[0]).toMatch(/^saturday/);
  });
});

describe('the next shuttle from East Hall', () => {
  it('counts down to it, twelve minutes after it leaves Wellesley', () => {
    expect(line('olin-east-hall', '2026-12-07', '07:46')).toMatchObject({
      line: 'next shuttle in 6 min',
      soon: true,
    });
  });

  it('highlights only the last ten minutes', () => {
    expect(line('olin-east-hall', '2026-12-07', '07:41').soon).toBe(false); // 11 min
    expect(line('olin-east-hall', '2026-12-07', '07:42').soon).toBe(true); // 10 min
  });

  it('says leaving now on the minute, then moves on to the one after', () => {
    expect(line('olin-east-hall', '2026-12-07', '07:52')).toMatchObject({
      line: 'shuttle leaving now',
      soon: true,
    });
    expect(line('olin-east-hall', '2026-12-07', '07:53')).toMatchObject({
      line: 'next shuttle in 29 min',
      soon: false,
    });
  });

  it('gives a clock time when it is an hour or more away', () => {
    expect(line('olin-east-hall', '2026-12-07', '06:00')).toEqual({
      line: 'next shuttle at 7:52am',
      soon: false,
      kind: 'clock',
    });
    // The 12:10 trip is the last before a break. The next one leaves Wellesley at 1:40.
    expect(line('olin-east-hall', '2026-12-07', '12:23').line).toBe('next shuttle at 1:52pm');
    expect(line('olin-east-hall', '2026-12-12', '10:00').line).toBe('next shuttle at 3:22pm');
  });

  it('lists where it goes next: Babson, then both Wellesley stops', () => {
    const board = boardAt('olin-east-hall', at('2026-12-07', '07:46'), bow);
    expect(board.upcoming[0].then.map((call) => [call.stop.short, formatClock(call.at)])).toEqual([
      ['Babson, Hollister lot', '7:55am'],
      ['Wellesley, Founders lot gates', '8:05am'],
      ['Wellesley, Campus Center', '8:07am'],
    ]);
  });

  it('remembers the one that just left, since it may be running late', () => {
    const now = at('2026-12-07', '07:54');
    const board = boardAt('olin-east-hall', now, bow);
    expect(board.last && formatClock(board.last.at)).toBe('7:52am');
    expect(board.last && now.minutes - board.last.at).toBe(2);
  });
});

describe('the other stops', () => {
  it('leaves Babson three minutes after Olin and only goes on to Wellesley', () => {
    const now = at('2026-12-07', '07:46');
    const board = boardAt('babson-hollister', now, bow);
    expect(shuttleHeadline(board, now).line).toBe('next shuttle in 9 min');
    expect(board.upcoming[0].then.map((call) => call.stop.short)).toEqual([
      'Wellesley, Founders lot gates',
      'Wellesley, Campus Center',
    ]);
  });

  it('leaves Wellesley for Olin and Babson, and does not list the ride back to Wellesley', () => {
    const now = at('2026-12-07', '07:35');
    const board = boardAt('wellesley-campus-center', now, bow);
    expect(shuttleHeadline(board, now).line).toBe('next shuttle in 5 min');
    expect(board.upcoming[0].then.map((call) => [call.stop.short, formatClock(call.at)])).toEqual([
      ['Wellesley, Founders lot gates', '7:42am'],
      ['Olin, East Hall', '7:52am'],
      ['Babson, Hollister lot', '7:55am'],
    ]);
  });

  it('has nothing to say about a stop it does not know', () => {
    const now = at('2026-12-07', '07:35');
    const board = boardAt('nowhere', now, bow);
    expect(board.upcoming).toEqual([]);
    expect(shuttleHeadline(board, now).line).toBe('no shuttle this week');
  });
});

describe('the end of the day', () => {
  it('rolls over to the next morning after the last weekday trip', () => {
    const now = at('2026-12-07', '21:23');
    const board = boardAt('olin-east-hall', now, bow);
    expect(shuttleHeadline(board, now)).toEqual({
      line: 'no more shuttles today',
      soon: false,
      kind: 'later',
    });
    expect(board.upcoming[0].date).toBe('2026-12-08');
    expect(board.upcoming[0].at).toBe(1440 + parseClock('07:52'));
    expect(board.upcoming).toHaveLength(26); // all of Tuesday
  });

  it('keeps going on a Tuesday night', () => {
    const now = at('2026-12-08', '21:23');
    const board = boardAt('olin-east-hall', now, bow);
    expect(shuttleHeadline(board, now).line).toBe('next shuttle in 29 min');
    expect(board.upcoming.map((departure) => formatClock(departure.at))).toEqual([
      '9:52pm',
      '10:22pm',
      '10:52pm',
    ]);
  });

  it('waits for Saturday afternoon after Friday night', () => {
    const now = at('2026-12-11', '21:23');
    const board = boardAt('olin-east-hall', now, bow);
    expect(shuttleHeadline(board, now).line).toBe('no more shuttles today');
    expect(board.upcoming[0].date).toBe('2026-12-12');
    expect(formatClock(board.upcoming[0].at)).toBe('3:22pm');
  });

  it('skips Sunday', () => {
    const lateSaturday = at('2026-12-12', '23:53');
    const afterLast = boardAt('olin-east-hall', lateSaturday, bow);
    expect(shuttleHeadline(afterLast, lateSaturday).line).toBe('no more shuttles today');
    expect(afterLast.upcoming[0].date).toBe('2026-12-14');
    expect(afterLast.upcoming[0].at).toBe(2 * 1440 + parseClock('07:52'));

    const sunday = at('2026-12-13', '12:00');
    expect(shuttleHeadline(boardAt('olin-east-hall', sunday, bow), sunday).line).toBe(
      'no shuttle today'
    );
  });

  it('carries the last Saturday trip past midnight on its way back to Wellesley', () => {
    const board = boardAt('olin-east-hall', at('2026-12-12', '23:45'), bow);
    expect(board.upcoming).toHaveLength(1);
    expect(board.upcoming[0].then.map((call) => formatClock(call.at))).toEqual([
      '11:55pm',
      '12:05am',
      '12:07am',
    ]);
  });

  it('still finds a trip that reaches a stop after midnight', () => {
    const late: Timetable = {
      stops: [
        { id: 'a', name: 'A', short: 'A', campus: 'one', offset: 0 },
        { id: 'b', name: 'B', short: 'B', campus: 'two', offset: 20 },
      ],
      runs: [{ days: ['monday'], departures: ['23:50'] }],
    };
    // Tuesday 12:05am. Monday's 11:50pm trip gets to B at 12:10am.
    const now = at('2026-12-08', '00:05');
    expect(shuttleHeadline(boardAt('b', now, late), now).line).toBe('next shuttle in 5 min');
  });
});

describe('unbrokenRuns', () => {
  const runLengths = (date: string) =>
    unbrokenRuns(boardAt('olin-east-hall', at(date, '06:00'), bow).upcoming).map(
      (run) => run.length
    );

  it('splits the day at the breaks in the timetable', () => {
    expect(runLengths('2026-12-07')).toEqual([5, 4, 4, 6, 4]); // Monday
    expect(runLengths('2026-12-08')).toEqual([5, 4, 4, 6, 7]); // Tuesday, with the late trips
    expect(runLengths('2026-12-12')).toEqual([8, 8]); // Saturday
  });
});

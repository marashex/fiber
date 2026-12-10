import { isNearby, orderGroups, type Orderable } from '../order';

const names = (list: Orderable[]) => list.map((item) => item.name);

// Three buildings. A is open and 500 m away, B is closed and 100 m away, C is open and 300 m
// away. In the data file's order, B comes first, then C, then A.
const a: Orderable = { name: 'A', open: true, meters: 500, rank: 2 };
const b: Orderable = { name: 'B', open: false, meters: 100, rank: 0 };
const c: Orderable = { name: 'C', open: true, meters: 300, rank: 1 };

describe('orderGroups', () => {
  it('puts open buildings first, nearest first within each', () => {
    expect(names(orderGroups([a, b, c]))).toEqual(['C', 'A', 'B']);
  });

  it('puts the nearest first when asked, open or not', () => {
    expect(names(orderGroups([a, b, c], { nearest: true }))).toEqual(['B', 'C', 'A']);
  });

  it('lets open come first when two are the same distance', () => {
    const d: Orderable = { name: 'D', open: false, meters: 300, rank: 3 };
    expect(names(orderGroups([d, c], { nearest: true }))).toEqual(['C', 'D']);
  });

  it('ignores distance when the phone is far from campus', () => {
    // Everything over 8 km away: open first, then the data file's order.
    const far = [a, b, c].map((item) => ({ ...item, meters: (item.meters ?? 0) + 10_000 }));
    expect(names(orderGroups(far))).toEqual(['C', 'A', 'B']);
    expect(names(orderGroups(far, { nearest: true }))).toEqual(['C', 'A', 'B']);
  });

  it('uses the usual order when there are no distances at all', () => {
    const blind = [a, b, c].map(({ meters: _, ...item }) => item);
    expect(names(orderGroups(blind, { nearest: true }))).toEqual(['C', 'A', 'B']);
  });

  it('puts a building with no point after the ones it can measure', () => {
    const unknown: Orderable = { name: 'E', open: true, rank: 0 };
    expect(names(orderGroups([unknown, a, c]))).toEqual(['C', 'A', 'E']);
    expect(names(orderGroups([unknown, a, b], { nearest: true }))).toEqual(['B', 'A', 'E']);
  });
});

describe('isNearby', () => {
  it('is true when anything is within about five miles', () => {
    expect(isNearby([a])).toBe(true);
    expect(isNearby([{ ...a, meters: 8_000 }])).toBe(false);
    expect(isNearby([{ name: 'E', open: true, rank: 0 }])).toBe(false);
  });
});

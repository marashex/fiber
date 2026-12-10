import { metersBetween } from '../../lib/geo';
import { type CampusNow, parseClock, weekdayOf } from '../../lib/time';
import week from '../__fixtures__/babson-week-2026-11-29.json';
import { type ApiWeek, placesFromApi, placesFromSnapshot } from '../babson';
import { olinDiningHall } from '../olin';
import { babsonSpot, spot, spotRank } from '../places';

const now: CampusNow = {
  date: '2026-12-05',
  minutes: parseClock('12:00'),
  weekday: weekdayOf('2026-12-05'),
};

describe('where the Babson places are', () => {
  const live = placesFromApi([week as ApiWeek]);
  const where = (name: string) => live.find((place) => place.name === name)?.spot?.name;

  it('puts every place in the live feed in a building we have a point for', () => {
    expect(live).toHaveLength(16);
    for (const place of live) {
      expect(place.spot?.point).toBeDefined();
    }
  });

  it('uses the names people use for the buildings', () => {
    expect(where('Trim Dining Hall')).toBe('Trim Hall');
    expect(where("Dunkin'")).toBe('Reynolds Campus Center');
    expect(where('Centennial Cafe')).toBe('Babson Commons at Horn Library');
    expect(where("Shah's Halal")).toBe("Babson's Olin Hall");
    expect(where('Village Coffee House')).toBe('HELV');
    expect(where('Baked Xpress')).toBe('Park Manor West');
  });

  it('puts the bundled usual hours in the same buildings', () => {
    const usual = placesFromSnapshot(now);
    for (const place of usual) {
      const match = live.find((candidate) => candidate.id === place.id);
      expect(place.spot).toEqual(match?.spot);
    }
  });
});

describe('babsonSpot', () => {
  it('matches on the feed id or on the feed name', () => {
    expect(babsonSpot({ id: '5e737a63c4b7ff0d1bc162bf' })?.id).toBe('babson-reynolds');
    expect(babsonSpot({ name: ' gordon m. trim hall ' })?.id).toBe('babson-trim');
    expect(babsonSpot({ id: 'renamed-id', name: 'HELV' })?.id).toBe('babson-helv');
  });

  it('keeps the name of a building it has no point for', () => {
    expect(babsonSpot({ id: 'new', name: 'Some New Hall' })).toEqual({
      id: 'babson:some new hall',
      name: 'Some New Hall',
    });
  });

  it('is undefined when there is nothing to go on', () => {
    expect(babsonSpot({})).toBeUndefined();
    expect(babsonSpot({ id: 'new' })).toBeUndefined();
  });
});

describe('the points themselves', () => {
  const campusCenter = spot('olin-campus-center')?.point;
  const all = [
    'olin-milas-hall',
    'babson-trim',
    'babson-reynolds',
    'babson-commons',
    'babson-olin-hall',
    'babson-helv',
    'babson-park-manor-west',
    'babson-horn-library',
  ];

  it('are all a walk from the Olin Campus Center, which catches a mistyped coordinate', () => {
    expect(campusCenter).toBeDefined();
    for (const id of all) {
      const point = spot(id)?.point;
      expect(point).toBeDefined();
      if (!campusCenter || !point) continue;
      const meters = metersBetween(campusCenter, point);
      expect(meters).toBeGreaterThan(50);
      expect(meters).toBeLessThan(1000);
    }
  });

  it('puts the Olin Dining Hall in the Campus Center, next door to Milas Hall', () => {
    expect(olinDiningHall(now).spot).toEqual(spot('olin-campus-center'));
    const milas = spot('olin-milas-hall')?.point;
    expect(campusCenter && milas && metersBetween(campusCenter, milas)).toBeLessThan(150);
  });

  it('keeps the order of the data file for ties', () => {
    expect(spotRank('babson-trim')).toBeLessThan(spotRank('babson-reynolds'));
    expect(spotRank('not-a-spot')).toBeGreaterThan(spotRank('babson-horn-library'));
  });
});

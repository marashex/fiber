import { formatDistance, metersBetween, whereLine } from '../geo';

describe('metersBetween', () => {
  it('is zero for the same point', () => {
    const point = { lat: 42.2936, lon: -71.2633 };
    expect(metersBetween(point, point)).toBe(0);
  });

  it('puts one degree of latitude at about 111.2 km', () => {
    const meters = metersBetween({ lat: 0, lon: 0 }, { lat: 1, lon: 0 });
    expect(meters).toBeGreaterThan(111_190);
    expect(meters).toBeLessThan(111_200);
  });

  it('measures the walk-sized gap from the Olin Campus Center to Trim at Babson', () => {
    // Worked by hand: 345 m north and 82 m east is about 355 m.
    const campusCenter = { lat: 42.293591, lon: -71.263307 };
    const trim = { lat: 42.296696, lon: -71.262313 };
    const meters = metersBetween(campusCenter, trim);
    expect(meters).toBeGreaterThan(350);
    expect(meters).toBeLessThan(360);
    expect(metersBetween(trim, campusCenter)).toBeCloseTo(meters, 6);
  });
});

describe('formatDistance', () => {
  it('says here when you are within about 150 feet', () => {
    expect(formatDistance(0)).toBe('here');
    expect(formatDistance(45)).toBe('here'); // 148 ft
  });

  it('uses feet, to the nearest 50, under a tenth of a mile', () => {
    expect(formatDistance(46)).toBe('150 ft'); // 151 ft
    expect(formatDistance(100)).toBe('350 ft'); // 328 ft
    expect(formatDistance(150)).toBe('500 ft'); // 492 ft
  });

  it('uses miles with one decimal from a tenth of a mile up', () => {
    expect(formatDistance(153)).toBe('0.1 mi'); // 502 ft
    expect(formatDistance(355)).toBe('0.2 mi');
    expect(formatDistance(1609.344)).toBe('1.0 mi');
    expect(formatDistance(16_000)).toBe('9.9 mi');
  });

  it('drops the decimal for long distances', () => {
    expect(formatDistance(16_100)).toBe('10 mi');
    expect(formatDistance(2_600_000)).toBe('1,616 mi');
  });
});

describe('whereLine', () => {
  it('is just the name when there is no distance', () => {
    expect(whereLine('Campus Center')).toBe('Campus Center');
  });

  it('adds how far away it is', () => {
    expect(whereLine('Campus Center', 355)).toBe('Campus Center, 0.2 mi away');
    expect(whereLine('Campus Center', 100)).toBe('Campus Center, 350 ft away');
  });

  it('says right here instead of a tiny number', () => {
    expect(whereLine('Campus Center', 10)).toBe('Campus Center, right here');
  });
});

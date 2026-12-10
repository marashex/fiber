import { StyleSheet, View } from 'react-native';

import { Mark } from '@/components/mark';
import { Txt } from '@/components/txt';
import { Spacing } from '@/constants/theme';
import { formatDistance, type Spot } from '@/lib/geo';
import { type Place, rowLine, type Status, statusAt } from '@/lib/hours';
import { type CampusNow, campusNow, formatClock } from '@/lib/time';
import type { BabsonResult } from '@/sources/babson';
import { spotRank } from '@/sources/places';

type Row = { place: Place; status: Status };

type Building = {
  id: string;
  name: string;
  /** How far it is from the phone, when we know. */
  meters?: number;
  /** A steady place in line, for when distance does not decide it. */
  rank: number;
  /** True when anything inside is open right now. */
  open: boolean;
  rows: Row[];
};

type BabsonListProps = {
  result: BabsonResult | null;
  now: CampusNow;
  /** Meters from the phone to a spot. Undefined when there is nothing to measure. */
  distance: (spot: Spot | undefined) => number | undefined;
};

const byName = (a: Row, b: Row) => a.place.name.localeCompare(b.place.name);

/** Open places first. Then closed ones, soonest to open first. No known opening goes last. */
const byOpenThenSoonest = (a: Row, b: Row) => {
  if (a.status.open !== b.status.open) return a.status.open ? -1 : 1;
  if (a.status.open) return byName(a, b);
  const at = (row: Row) => (!row.status.open && row.status.next ? row.status.next.at : Infinity);
  const [first, second] = [at(a), at(b)];
  return first === second ? byName(a, b) : first - second;
};

/** From further than this, which building is nearest is noise. About five miles. */
const NEARBY_METERS = 8_000;

const bySteadyOrder = (a: Building, b: Building) => a.rank - b.rank || a.name.localeCompare(b.name);

/** Buildings with something open first. Then the nearest, when you are close enough to care. */
const byOpenThenNearest = (nearby: boolean) => (a: Building, b: Building) => {
  if (a.open !== b.open) return a.open ? -1 : 1;
  const [first, second] = [a.meters ?? Infinity, b.meters ?? Infinity];
  if (nearby && first !== second) return first - second;
  return bySteadyOrder(a, b);
};

function byBuilding(rows: Row[], distance: BabsonListProps['distance']): Building[] {
  const buildings = new Map<string, Building>();
  for (const row of rows) {
    const spot = row.place.spot;
    const id = spot?.id ?? 'unlisted';
    const building = buildings.get(id) ?? {
      id,
      name: spot?.name ?? 'building not listed',
      meters: distance(spot),
      rank: spot ? spotRank(spot.id) : Infinity,
      open: false,
      rows: [],
    };
    building.rows.push(row);
    building.open = building.open || row.status.open;
    buildings.set(id, building);
  }
  const list = [...buildings.values()];
  for (const building of list) building.rows.sort(byOpenThenSoonest);
  const nearby = list.some(
    (building) => building.meters != null && building.meters < NEARBY_METERS
  );
  return list.sort(byOpenThenNearest(nearby));
}

/**
 * Every Babson place, one line each, grouped by the building it is in. The building line
 * says where, and how far when we know. Buildings with something open come first.
 */
export function BabsonList({ result, now, distance }: BabsonListProps) {
  if (!result) {
    return (
      <View style={styles.section}>
        <Txt variant="bodyStrong">Babson</Txt>
        <Txt variant="small" color="muted">
          loading hours
        </Txt>
      </View>
    );
  }

  const rows = result.places.map((place) => ({ place, status: statusAt(place, now) }));
  const buildings = byBuilding(rows, distance);

  return (
    <View style={styles.section}>
      <Txt variant="bodyStrong">Babson</Txt>

      {result.source === 'usual' && (
        <Txt variant="small">
          couldn&apos;t reach babson&apos;s live schedule, so these are the usual hours. pull down
          to try again.
        </Txt>
      )}

      {!rows.some((row) => row.status.open) && (
        <Txt color="muted">nothing at babson is open right now</Txt>
      )}

      {buildings.map((building) => (
        <View key={building.id} style={styles.building}>
          <BuildingLine building={building} />
          {building.rows.map((row) => (
            <PlaceRow key={row.place.id} row={row} now={now} />
          ))}
        </View>
      ))}

      {result.source === 'live' && result.loadedAt != null && (
        <Txt variant="small" color="muted">
          from dineoncampus.com, loaded {formatClock(campusNow(new Date(result.loadedAt)).minutes)}
        </Txt>
      )}
    </View>
  );
}

function BuildingLine({ building }: { building: Building }) {
  const distance = building.meters == null ? undefined : formatDistance(building.meters);
  const away = distance == null ? undefined : distance === 'here' ? 'here' : `${distance} away`;
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="header"
      accessibilityLabel={[building.name, away].filter(Boolean).join(', ')}>
      <Txt variant="smallStrong" color={building.open ? 'ink' : 'muted'} style={styles.name}>
        {building.name}
      </Txt>
      {distance != null && (
        <Txt variant="small" color="muted" maxFontSizeMultiplier={1.4} style={styles.line}>
          {distance}
        </Txt>
      )}
    </View>
  );
}

function PlaceRow({ row, now }: { row: Row; now: CampusNow }) {
  const { place, status } = row;
  const line = rowLine(status, now);
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${place.name}, ${status.open && !status.allDay ? 'open ' : ''}${line}`}>
      <Txt
        numberOfLines={1}
        color={status.open ? 'ink' : 'muted'}
        maxFontSizeMultiplier={1.4}
        style={styles.name}>
        {place.name}
      </Txt>
      <Txt
        variant={status.open ? 'bodyStrong' : 'body'}
        color={status.open ? 'ink' : 'muted'}
        maxFontSizeMultiplier={1.4}
        style={styles.line}>
        <Mark on={status.open}>{line}</Mark>
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.three,
  },
  building: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  /** The name gives way first. The line on the right is the point, so it never truncates. */
  name: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  line: {
    flexShrink: 0,
  },
});

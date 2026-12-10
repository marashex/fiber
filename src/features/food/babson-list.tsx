import { StyleSheet, View } from 'react-native';

import { Mark } from '@/components/mark';
import { Txt } from '@/components/txt';
import { Spacing } from '@/constants/theme';
import { type Place, rowLine, type Status, statusAt } from '@/lib/hours';
import { type CampusNow, campusNow, formatClock } from '@/lib/time';
import type { BabsonResult } from '@/sources/babson';

type Row = { place: Place; status: Status };

const byName = (a: Row, b: Row) => a.place.name.localeCompare(b.place.name);

/** Closed places that open soonest come first. Ones with no known opening go last. */
const byNextOpening = (a: Row, b: Row) => {
  const at = (row: Row) => (!row.status.open && row.status.next ? row.status.next.at : Infinity);
  return at(a) - at(b) || byName(a, b);
};

/** Every Babson place, one line each: what is open now, then what is closed and when it opens. */
export function BabsonList({ result, now }: { result: BabsonResult | null; now: CampusNow }) {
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
  const open = rows.filter((row) => row.status.open).sort(byName);
  const closed = rows.filter((row) => !row.status.open).sort(byNextOpening);

  return (
    <View style={styles.section}>
      <Txt variant="bodyStrong">Babson</Txt>

      {result.source === 'usual' && (
        <Txt variant="small">
          couldn&apos;t reach babson&apos;s live schedule, so these are the usual hours. pull down
          to try again.
        </Txt>
      )}

      <View style={styles.group}>
        <Txt variant="smallStrong" color="muted" accessibilityRole="header">
          open now
        </Txt>
        {open.length === 0 ? (
          <Txt color="muted">nothing at babson is open right now</Txt>
        ) : (
          open.map((row) => <PlaceRow key={row.place.id} row={row} now={now} />)
        )}
      </View>

      {closed.length > 0 && (
        <View style={styles.group}>
          <Txt variant="smallStrong" color="muted" accessibilityRole="header">
            closed
          </Txt>
          {closed.map((row) => (
            <PlaceRow key={row.place.id} row={row} now={now} />
          ))}
        </View>
      )}

      {result.source === 'live' && result.loadedAt != null && (
        <Txt variant="small" color="muted">
          from dineoncampus.com, loaded {formatClock(campusNow(new Date(result.loadedAt)).minutes)}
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
  group: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  /** The name gives way first. The status line is the point, so it never truncates. */
  name: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  line: {
    flexShrink: 0,
  },
});

import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { Mark } from '@/components/mark';
import { Txt } from '@/components/txt';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { type Board, type Departure, shuttleHeadline, unbrokenRuns } from '@/lib/shuttle';
import { type CampusNow, formatClock, weekdayOf, weekdayShort } from '@/lib/time';

/** How long after its time a shuttle is still worth mentioning, since it may be running late. */
const JUST_DUE_MINUTES = 5;

/** "tomorrow" for the next calendar day, otherwise the weekday. */
function dayWord(departure: Departure): string {
  return departure.at < 2 * 1440 ? 'tomorrow' : weekdayShort(weekdayOf(departure.date));
}

type NextShuttleProps = {
  board: Board;
  now: CampusNow;
  /** The stop it leaves from, as it reads mid-sentence: "East Hall". */
  leaves: string;
};

/**
 * The big line for the next shuttle, when it is scheduled to leave, and the stops it makes
 * after that. Everything here is the timetable. Nothing knows where the bus really is.
 */
export function NextShuttle({ board, now, leaves }: NextShuttleProps) {
  const theme = useTheme();
  const { line, soon, kind } = shuttleHeadline(board, now);
  const next = board.upcoming[0];
  const today = next != null && next.at < 1440;
  const sinceLast = board.last ? now.minutes - board.last.at : Infinity;

  // The line under the headline adds whatever the headline left out.
  const detail =
    next == null
      ? undefined
      : kind === 'wait'
        ? `scheduled to leave ${leaves} at ${formatClock(next.at)}`
        : kind === 'clock'
          ? `that is when it is scheduled to leave ${leaves}`
          : `the next one is scheduled to leave ${leaves} ${dayWord(next)} at ${formatClock(next.at)}`;

  return (
    <View style={styles.block}>
      <View accessible>
        <Txt variant="headline" maxFontSizeMultiplier={1.4}>
          <Mark on={soon}>{line}</Mark>
        </Txt>
        {detail != null && <Txt>{detail}</Txt>}
      </View>

      {board.last != null && sinceLast <= JUST_DUE_MINUTES && (
        <Txt variant="small" color="muted">
          the {formatClock(board.last.at)} was due {sinceLast} min ago. it may be running late.
        </Txt>
      )}

      {today && next.then.length > 0 && (
        <Card style={styles.stops}>
          {next.then.map((call, index) => (
            <View
              key={call.stop.id}
              style={styles.stop}
              accessible
              accessibilityLabel={`${call.stop.short}, ${formatClock(call.at)}`}>
              {/* The route as a line with a dot per stop. Drawing only, so screen readers skip it. */}
              <View style={styles.track} importantForAccessibility="no-hide-descendants">
                <View
                  style={[
                    styles.segment,
                    { backgroundColor: index === 0 ? 'transparent' : theme.muted },
                  ]}
                />
                <View style={[styles.dot, { borderColor: theme.ink, backgroundColor: theme.card }]} />
                <View
                  style={[
                    styles.segment,
                    {
                      backgroundColor:
                        index === next.then.length - 1 ? 'transparent' : theme.muted,
                    },
                  ]}
                />
              </View>
              <Txt variant="small" style={styles.time}>
                {formatClock(call.at)}
              </Txt>
              <Txt variant="small" style={styles.stopName}>
                {call.stop.short}
              </Txt>
            </View>
          ))}
        </Card>
      )}
    </View>
  );
}

/**
 * The rest of the day's departures from this stop. Each row is one unbroken run of trips,
 * so a new row means the timetable has a break there.
 */
export function Departures({ board }: { board: Board }) {
  const theme = useTheme();
  const next = board.upcoming[0];
  if (!next) return null;
  const today = next.at < 1440;
  // Today's next one is already the big line. For a later day, list that whole day.
  const rest = today ? board.upcoming.slice(1) : board.upcoming;

  if (rest.length === 0) {
    return (
      <Txt variant="small" color="muted">
        that is the last one today.
      </Txt>
    );
  }

  return (
    <View style={styles.later}>
      <Txt variant="smallStrong" color="muted" accessibilityRole="header">
        {today ? 'after that' : dayWord(next)}
      </Txt>
      {unbrokenRuns(rest).map((run) => {
        const times = run.map((departure) => formatClock(departure.at));
        return (
          <View key={run[0].at} style={styles.run} accessible accessibilityLabel={times.join(', ')}>
            {times.map((time) => (
              <Txt
                key={time}
                variant="small"
                style={[styles.cell, { backgroundColor: theme.card }]}>
                {time}
              </Txt>
            ))}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: Spacing.three,
  },
  stops: {
    gap: 0,
  },
  stop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 32,
  },
  /** One stop's piece of the route line: half a line above the dot, half below. */
  track: {
    width: 12,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  segment: {
    flex: 1,
    width: 2,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  time: {
    minWidth: 64,
    fontVariant: ['tabular-nums'],
  },
  stopName: {
    flexShrink: 1,
  },
  later: {
    gap: Spacing.three,
  },
  /** One unbroken run of trips. The cells share a width, so a run that wraps still lines up. */
  run: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  /** One departure time, in a small white cell. The cells share a width so the grid lines up. */
  cell: {
    minWidth: 76,
    paddingVertical: Spacing.one + Spacing.half,
    paddingHorizontal: Spacing.two,
    borderRadius: 10,
    overflow: 'hidden',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});

import { StyleSheet, View } from 'react-native';

import { Mark } from '@/components/mark';
import { Txt } from '@/components/txt';
import { Spacing } from '@/constants/theme';
import { headline, type Place, spansToday, spanState, statusAt } from '@/lib/hours';
import { type CampusNow, formatClock } from '@/lib/time';

/**
 * The Olin Dining Hall gets the big line, because it is the one most people opened the app for.
 * Under it: today's meals, with the past ones dimmed.
 */
export function OlinHero({ place, now }: { place: Place; now: CampusNow }) {
  const status = statusAt(place, now);
  const line = headline(status, now);
  const spans = spansToday(place, now);

  return (
    <View style={styles.hero}>
      <View accessible accessibilityLabel={`${place.name}, ${line}`}>
        <Txt variant="bodyStrong">{place.name}</Txt>
        <Txt variant="headline" maxFontSizeMultiplier={1.4}>
          <Mark on={status.open}>{line}</Mark>
        </Txt>
      </View>

      <View style={styles.schedule}>
        {spans.length === 0 ? (
          <Txt variant="small" color="muted">
            no meals today
          </Txt>
        ) : (
          spans.map((span) => {
            const state = spanState(span, now);
            const times = `${formatClock(span.start)} to ${formatClock(span.end)}`;
            return (
              <View
                key={`${span.label}-${span.start}`}
                style={styles.meal}
                accessible
                accessibilityLabel={`${span.label}, ${times}${state === 'now' ? ', now' : ''}`}>
                <Txt
                  variant={state === 'now' ? 'smallStrong' : 'small'}
                  color={state === 'past' ? 'muted' : 'ink'}>
                  {span.label}
                </Txt>
                <Txt
                  variant={state === 'now' ? 'smallStrong' : 'small'}
                  color={state === 'past' ? 'muted' : 'ink'}>
                  {times}
                </Txt>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: Spacing.three,
  },
  schedule: {
    gap: Spacing.one,
  },
  meal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
});

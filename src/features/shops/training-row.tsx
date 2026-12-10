import { Pressable, StyleSheet, View } from 'react-native';

import { Txt } from '@/components/txt';
import { Spacing } from '@/constants/theme';
import type { Training } from '@/lib/trainings';
import { formatClock, monthDay, weekdayOf, weekdayShort } from '@/lib/time';

/** "Tue, Dec 15, 2pm to 4pm". */
export function whenLine(training: Training): string {
  const day = `${weekdayShort(weekdayOf(training.date))}, ${monthDay(training.date)}`;
  const time =
    training.start != null
      ? formatClock(training.start) +
        (training.end != null ? ` to ${formatClock(training.end)}` : '')
      : training.timeText || 'no time given';
  return `${day}, ${time}`;
}

/** "3 spots", "1 spot", "full", or the sheet's own word. */
export function spotsLine(training: Training): string {
  if (training.spots != null) {
    if (training.spots === 0) return 'full';
    return `${training.spots} ${training.spots === 1 ? 'spot' : 'spots'}`;
  }
  return training.availText.toLowerCase() || (training.open ? 'open' : 'full');
}

type TrainingRowProps = {
  training: Training;
  starred: boolean;
  onStar: () => void;
};

/** One sign-up time: when, what and with whom, how many spots, and a star. */
export function TrainingRow({ training, starred, onStar }: TrainingRowProps) {
  const detail = [
    training.type !== training.tab ? training.type : '',
    training.who && `with ${training.who}`,
  ]
    .filter(Boolean)
    .join(' ');
  const spots = spotsLine(training);

  return (
    <View style={styles.row}>
      <View
        style={styles.text}
        accessible
        accessibilityLabel={[whenLine(training), detail, spots].filter(Boolean).join(', ')}>
        <Txt variant="bodyStrong" color={training.open ? 'ink' : 'muted'}>
          {whenLine(training)}
        </Txt>
        {detail !== '' && (
          <Txt variant="small" color="muted">
            {detail}
          </Txt>
        )}
      </View>
      <Txt variant={training.open ? 'bodyStrong' : 'body'} color={training.open ? 'ink' : 'muted'}>
        {spots}
      </Txt>
      <Pressable
        onPress={onStar}
        accessibilityRole="switch"
        accessibilityLabel="starred"
        accessibilityState={{ checked: starred }}
        accessibilityHint="stars this time, so it sorts to the top"
        hitSlop={Spacing.two}
        style={({ pressed }) => [styles.star, pressed && styles.pressed]}>
        <Txt variant="bodyStrong" color={starred ? 'ink' : 'muted'}>
          {starred ? '★' : '☆'}
        </Txt>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.one,
  },
  text: {
    flex: 1,
  },
  star: {
    minWidth: 24,
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});

import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Choices } from '@/components/choices';
import { Screen } from '@/components/screen';
import { Txt } from '@/components/txt';
import { Spacing } from '@/constants/theme';
import { Departures, NextShuttle } from '@/features/transit/next-shuttle';
import { useCampusNow } from '@/hooks/use-campus-now';
import { boardAt, caveatsOn } from '@/lib/shuttle';
import { bow, BOW_ORIGINS, type BowOrigin, bowOperator } from '@/sources/bow';

const ORIGINS = BOW_ORIGINS.map((origin) => ({
  value: origin.value,
  label: origin.label,
  hint: `shuttles from ${origin.leaves}`,
}));

export default function TransitScreen() {
  const now = useCampusNow();
  const [from, setFrom] = useState<BowOrigin>('olin-east-hall');
  const origin = BOW_ORIGINS.find((candidate) => candidate.value === from) ?? BOW_ORIGINS[0];
  const board = boardAt(origin.value, now, bow);
  // Caveats are about the day whose times are on screen, which is not always today.
  const caveats = caveatsOn(board.upcoming[0]?.date ?? now.date, bow);

  return (
    <Screen title="transit">
      <View>
        <Txt variant="bodyStrong">BOW shuttle</Txt>
        <Choices lead="from" options={ORIGINS} value={from} onChange={setFrom} />
      </View>

      <NextShuttle board={board} now={now} leaves={origin.leaves} />
      <Departures board={board} />

      <View style={styles.notes}>
        {caveats.map((caveat) => (
          <Txt key={caveat} variant="small">
            {caveat}
          </Txt>
        ))}
        <Txt variant="small" color="muted">
          times are from the published timetable. the shuttle isn&apos;t tracked, so it can run
          late.
        </Txt>
        <Txt variant="small" color="muted">
          no shuttle on sundays. the timetable gives no dates for breaks, so check before counting
          on it then.
        </Txt>
        <Txt variant="small" color="muted">
          free to ride. run by {bowOperator.name}.
        </Txt>
        <Pressable
          // A device with no phone app (a tablet, a simulator) just does nothing.
          onPress={() =>
            void Linking.openURL(`tel:${bowOperator.phone.replace(/\D/g, '')}`).catch(() => {})
          }
          accessibilityRole="link"
          accessibilityHint="calls the shuttle operator"
          hitSlop={Spacing.two}
          style={({ pressed }) => [styles.call, pressed && styles.pressed]}>
          <Txt variant="small" style={styles.phone}>
            call {bowOperator.phone}
          </Txt>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  notes: {
    gap: Spacing.two,
  },
  call: {
    alignSelf: 'flex-start',
  },
  phone: {
    textDecorationLine: 'underline',
  },
  pressed: {
    opacity: 0.6,
  },
});

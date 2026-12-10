import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { Choices } from '@/components/choices';
import { FinePrint, Note } from '@/components/fine-print';
import { Icon } from '@/components/icon';
import { PillButton } from '@/components/pill-button';
import { Screen } from '@/components/screen';
import { Txt } from '@/components/txt';
import { Spacing } from '@/constants/theme';
import { Departures, NextShuttle } from '@/features/transit/next-shuttle';
import { useCampusNow } from '@/hooks/use-campus-now';
import { boardAt, caveatsOn } from '@/lib/shuttle';
import { longDate } from '@/lib/time';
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
    <Screen title="transit" subtitle={longDate(now.date)}>
      <View>
        <Txt variant="bodyStrong">BOW shuttle</Txt>
        <Choices lead="from" options={ORIGINS} value={from} onChange={setFrom} />
      </View>

      <NextShuttle board={board} now={now} leaves={origin.leaves} />
      <Departures board={board} />

      {caveats.length > 0 && (
        <Card>
          <View style={styles.heading}>
            <Icon
              name={{ ios: 'exclamationmark.circle', android: 'error', web: 'error' }}
              color="ink"
            />
            <Txt variant="smallStrong">heads up</Txt>
          </View>
          {caveats.map((caveat) => (
            <Txt key={caveat} variant="small">
              {caveat}
            </Txt>
          ))}
        </Card>
      )}

      <FinePrint>
        <Note>
          times are from the published timetable. the shuttle isn&apos;t tracked, so it can run
          late.
        </Note>
        <Note>
          no shuttle on sundays. the timetable gives no dates for breaks, so check before counting
          on it then.
        </Note>
        <Note>free to ride. run by {bowOperator.name}.</Note>
        <PillButton
          // A device with no phone app (a tablet, a simulator) just does nothing.
          onPress={() =>
            void Linking.openURL(`tel:${bowOperator.phone.replace(/\D/g, '')}`).catch(() => {})
          }
          role="link"
          hint="calls the shuttle operator"
          icon={{ ios: 'phone.fill', android: 'call', web: 'call' }}>
          {`call ${bowOperator.phone}`}
        </PillButton>
      </FinePrint>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
});

import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { PillButton } from '@/components/pill-button';
import { Txt } from '@/components/txt';
import { Spacing } from '@/constants/theme';
import { type CampusNow, campusNow, formatClock, monthDay } from '@/lib/time';
import type { HornResult } from '@/sources/libraries';

import { LibraryCard } from './library-card';

type HornSectionProps = {
  result: HornResult | null;
  now: CampusNow;
  /** How far it is from the phone, when we know. */
  meters?: number;
  /** Ask LibCal again. */
  onRetry: () => void;
  /** True while asking again. */
  retrying: boolean;
};

/** Babson's Horn Library, plus a line about where its hours came from. */
export function HornSection({ result, now, meters, onRetry, retrying }: HornSectionProps) {
  if (!result) {
    return (
      <Card>
        <Txt variant="bodyStrong">Horn Library</Txt>
        <Txt variant="small" color="muted">
          loading hours
        </Txt>
      </Card>
    );
  }

  return (
    <View style={styles.section}>
      <Card>
        <LibraryCard place={result.place} now={now} meters={meters} showDays />
      </Card>

      {result.source === 'saved' && (
        <View style={styles.retry}>
          <Txt variant="small">
            couldn&apos;t reach the library&apos;s live hours, so these are from its calendar as
            saved{result.savedOn ? ` on ${monthDay(result.savedOn)}` : ''}.
          </Txt>
          <PillButton
            onPress={onRetry}
            hint="asks the library for its hours again"
            icon={{ ios: 'arrow.clockwise', android: 'refresh', web: 'refresh' }}>
            {retrying ? 'trying again' : 'try again'}
          </PillButton>
        </View>
      )}

      {result.source === 'live' && result.loadedAt != null && (
        <Txt variant="small" color="muted">
          from babson.libcal.com, loaded {formatClock(campusNow(new Date(result.loadedAt)).minutes)}
        </Txt>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.three,
  },
  retry: {
    gap: Spacing.two,
  },
});

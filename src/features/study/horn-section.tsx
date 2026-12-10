import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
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
};

/** Babson's Horn Library, plus a line about where its hours came from. */
export function HornSection({ result, now, meters }: HornSectionProps) {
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
        <Txt variant="small">
          couldn&apos;t reach the library&apos;s live hours, so these are from its calendar as saved
          {result.savedOn ? ` on ${monthDay(result.savedOn)}` : ''}. pull down to try again.
        </Txt>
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
});

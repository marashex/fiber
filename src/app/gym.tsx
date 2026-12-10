import { RefreshControl, StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { Screen } from '@/components/screen';
import { Txt } from '@/components/txt';
import { Spacing } from '@/constants/theme';
import { GymCard } from '@/features/gym/gym-card';
import { DistanceNote, LocationLine } from '@/features/location/location-line';
import { refreshLocation } from '@/features/location/store';
import { useDistance } from '@/features/location/use-location';
import { useCampusNow } from '@/hooks/use-campus-now';
import { useTheme } from '@/hooks/use-theme';
import { lgrac, lgracFullName } from '@/sources/gym';

export default function GymScreen() {
  const theme = useTheme();
  const now = useCampusNow();
  const distance = useDistance();
  const place = lgrac(now);

  // Nothing here is fetched, so pull-to-refresh only looks for the phone again.
  const refresh = () => void refreshLocation();

  return (
    <Screen
      title="gym"
      refreshControl={
        <RefreshControl refreshing={false} onRefresh={refresh} tintColor={theme.muted} />
      }>
      <LocationLine />
      <Card>
        <GymCard
          place={place}
          now={now}
          meters={distance(place.spot)}
          note={`Babson's ${lgracFullName}. open to Olin students with an Olin ID.`}
        />
      </Card>
      <View style={styles.notes}>
        <Txt variant="small" color="muted">
          hours are the ones Babson RecFit posts. RecFit doesn&apos;t post when break hours start
          and end, so those dates follow Babson&apos;s academic calendar.
        </Txt>
        <Txt variant="small" color="muted">
          holiday and graduation weekend hours vary and aren&apos;t listed here.
        </Txt>
      </View>
      <DistanceNote />
    </Screen>
  );
}

const styles = StyleSheet.create({
  notes: {
    gap: Spacing.two,
  },
});

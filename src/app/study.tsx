import { RefreshControl } from 'react-native';

import { Card } from '@/components/card';
import { Screen } from '@/components/screen';
import { DistanceNote, LocationLine } from '@/features/location/location-line';
import { refreshLocation } from '@/features/location/store';
import { useDistance } from '@/features/location/use-location';
import { HornSection } from '@/features/study/horn-section';
import { LibraryCard } from '@/features/study/library-card';
import { useHorn } from '@/features/study/use-study';
import { useCampusNow } from '@/hooks/use-campus-now';
import { useTheme } from '@/hooks/use-theme';
import { olinLibrary } from '@/sources/libraries';

export default function StudyScreen() {
  const theme = useTheme();
  const now = useCampusNow();
  const horn = useHorn(now.date);
  const distance = useDistance();
  const olin = olinLibrary(now);

  const refresh = () => {
    void refreshLocation();
    void horn.refresh();
  };

  return (
    <Screen
      title="study"
      refreshControl={
        <RefreshControl refreshing={horn.refreshing} onRefresh={refresh} tintColor={theme.muted} />
      }>
      <LocationLine />
      <Card>
        <LibraryCard
          place={olin}
          now={now}
          meters={distance(olin.spot)}
          note="keycard access around the clock, per library.olin.edu."
        />
      </Card>
      <HornSection result={horn.result} now={now} meters={distance(horn.result?.place.spot)} />
      <DistanceNote />
    </Screen>
  );
}

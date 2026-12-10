import { RefreshControl } from 'react-native';

import { Card } from '@/components/card';
import { FinePrint } from '@/components/fine-print';
import { Screen } from '@/components/screen';
import { DistanceNote, LocationLine } from '@/features/location/location-line';
import { refreshLocation } from '@/features/location/store';
import { useDistance, useLocation } from '@/features/location/use-location';
import { HornSection } from '@/features/study/horn-section';
import { LibraryCard } from '@/features/study/library-card';
import { useHorn } from '@/features/study/use-study';
import { useCampusNow } from '@/hooks/use-campus-now';
import { useTheme } from '@/hooks/use-theme';
import { longDate } from '@/lib/time';
import { olinLibrary } from '@/sources/libraries';

export default function StudyScreen() {
  const theme = useTheme();
  const now = useCampusNow();
  const horn = useHorn(now.date);
  const distance = useDistance();
  const location = useLocation();
  const olin = olinLibrary(now);

  const refresh = () => {
    void refreshLocation();
    void horn.refresh();
  };

  return (
    <Screen
      title="study"
      subtitle={longDate(now.date)}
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
      {location.status === 'on' && (
        <FinePrint>
          <DistanceNote />
        </FinePrint>
      )}
    </Screen>
  );
}

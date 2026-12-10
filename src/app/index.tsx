import { useState } from 'react';
import { RefreshControl } from 'react-native';

import { Screen } from '@/components/screen';
import { BabsonList } from '@/features/food/babson-list';
import { type CampusChoice, CampusFilter } from '@/features/food/campus-filter';
import { OlinHero } from '@/features/food/olin-hero';
import { useBabson } from '@/features/food/use-food';
import { DistanceNote, LocationLine } from '@/features/location/location-line';
import { refreshLocation } from '@/features/location/store';
import { useDistance } from '@/features/location/use-location';
import { useCampusNow } from '@/hooks/use-campus-now';
import { useTheme } from '@/hooks/use-theme';
import { olinDiningHall } from '@/sources/olin';

export default function FoodScreen() {
  const theme = useTheme();
  const now = useCampusNow();
  const babson = useBabson(now.date);
  const distance = useDistance();
  const [campus, setCampus] = useState<CampusChoice>('all');
  const olin = olinDiningHall(now);

  const refresh = () => {
    void refreshLocation();
    void babson.refresh();
  };

  return (
    <Screen
      title="food"
      refreshControl={
        <RefreshControl
          refreshing={babson.refreshing}
          onRefresh={refresh}
          tintColor={theme.muted}
        />
      }>
      <CampusFilter value={campus} onChange={setCampus} />
      <LocationLine />
      {campus !== 'babson' && <OlinHero place={olin} now={now} meters={distance(olin.spot)} />}
      {campus !== 'olin' && <BabsonList result={babson.result} now={now} distance={distance} />}
      <DistanceNote />
    </Screen>
  );
}

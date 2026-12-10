import { useState } from 'react';
import { RefreshControl } from 'react-native';

import { Screen } from '@/components/screen';
import { BabsonList } from '@/features/food/babson-list';
import { type CampusChoice, CampusFilter } from '@/features/food/campus-filter';
import { OlinHero } from '@/features/food/olin-hero';
import { useBabson, useCampusNow } from '@/features/food/use-food';
import { useTheme } from '@/hooks/use-theme';
import { olinDiningHall } from '@/sources/olin';

export default function FoodScreen() {
  const theme = useTheme();
  const now = useCampusNow();
  const babson = useBabson(now.date);
  const [campus, setCampus] = useState<CampusChoice>('all');

  return (
    <Screen
      title="food"
      refreshControl={
        <RefreshControl
          refreshing={babson.refreshing}
          onRefresh={babson.refresh}
          tintColor={theme.muted}
        />
      }>
      <CampusFilter value={campus} onChange={setCampus} />
      {campus !== 'babson' && <OlinHero place={olinDiningHall(now)} now={now} />}
      {campus !== 'olin' && <BabsonList result={babson.result} now={now} />}
    </Screen>
  );
}

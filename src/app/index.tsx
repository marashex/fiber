import { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { Chip, ChipRow } from '@/components/chip';
import { FinePrint } from '@/components/fine-print';
import { Screen } from '@/components/screen';
import { SectionHeader } from '@/components/section-header';
import { Spacing } from '@/constants/theme';
import { BabsonList } from '@/features/food/babson-list';
import { type CampusChoice, CampusFilter } from '@/features/food/campus-filter';
import { OlinHero } from '@/features/food/olin-hero';
import { useBabson } from '@/features/food/use-food';
import { DistanceNote, LocationLine } from '@/features/location/location-line';
import { enableLocation, refreshLocation } from '@/features/location/store';
import { useDistance, useLocation } from '@/features/location/use-location';
import { useCampusNow } from '@/hooks/use-campus-now';
import { useTheme } from '@/hooks/use-theme';
import { longDate } from '@/lib/time';
import { olinDiningHall } from '@/sources/olin';

export default function FoodScreen() {
  const theme = useTheme();
  const now = useCampusNow();
  const babson = useBabson(now.date);
  const distance = useDistance();
  const location = useLocation();
  const [campus, setCampus] = useState<CampusChoice>('all');
  const [openOnly, setOpenOnly] = useState(false);
  const [nearest, setNearest] = useState(false);
  const olin = olinDiningHall(now);

  // Turning on "nearest" is a tap, so it may ask for location, the same as the link does.
  const toggleNearest = () => {
    if (!nearest && location.status === 'off' && location.canAsk) void enableLocation();
    setNearest(!nearest);
  };

  const refresh = () => {
    void refreshLocation();
    void babson.refresh();
  };

  return (
    <Screen
      title="food"
      subtitle={longDate(now.date)}
      refreshControl={
        <RefreshControl
          refreshing={babson.refreshing}
          onRefresh={refresh}
          tintColor={theme.muted}
        />
      }>
      <View style={styles.controls}>
        <CampusFilter value={campus} onChange={setCampus} />
        <ChipRow>
          <Chip
            label="open now"
            on={openOnly}
            onPress={() => setOpenOnly(!openOnly)}
            hint="shows only places that are open now"
          />
          <Chip
            label="nearest"
            on={nearest}
            onPress={toggleNearest}
            hint="puts the nearest building first"
          />
        </ChipRow>
        <LocationLine />
      </View>
      {campus !== 'babson' && (
        <View style={styles.section}>
          <SectionHeader title="Olin" />
          <Card>
            <OlinHero place={olin} now={now} meters={distance(olin.spot)} />
          </Card>
        </View>
      )}
      {campus !== 'olin' && (
        <BabsonList
          result={babson.result}
          now={now}
          distance={distance}
          openOnly={openOnly}
          nearest={nearest}
        />
      )}
      {location.status === 'on' && (
        <FinePrint>
          <DistanceNote />
        </FinePrint>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  controls: {
    gap: Spacing.three,
  },
  section: {
    gap: Spacing.three,
  },
});

import { Card } from '@/components/card';
import { FinePrint, Note } from '@/components/fine-print';
import { Screen } from '@/components/screen';
import { GymCard } from '@/features/gym/gym-card';
import { DistanceNote, LocationLine } from '@/features/location/location-line';
import { useDistance } from '@/features/location/use-location';
import { useCampusNow } from '@/hooks/use-campus-now';
import { longDate } from '@/lib/time';
import { lgrac, lgracFullName } from '@/sources/gym';

export default function GymScreen() {
  const now = useCampusNow();
  const distance = useDistance();
  const place = lgrac(now);

  return (
    <Screen title="gym" subtitle={longDate(now.date)}>
      <LocationLine />
      <Card>
        <GymCard
          place={place}
          now={now}
          meters={distance(place.spot)}
          note={`Babson's ${lgracFullName}. open to Olin students with an Olin ID.`}
        />
      </Card>
      <FinePrint>
        <Note>
          hours are the ones Babson RecFit posts. RecFit doesn&apos;t post when break hours start
          and end, so those dates follow Babson&apos;s academic calendar.
        </Note>
        <Note>holiday and graduation weekend hours vary and aren&apos;t listed here.</Note>
        <DistanceNote />
      </FinePrint>
    </Screen>
  );
}

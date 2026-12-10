import { PairRow, PairRows, PlaceHero } from '@/components/place-hero';
import { Txt } from '@/components/txt';
import { whereLine } from '@/lib/geo';
import { dayLine, hasHoursFor, headline, type Place, statusAt } from '@/lib/hours';
import { addDays, type CampusNow, monthDay } from '@/lib/time';
import { seasonOn } from '@/sources/gym';

type GymCardProps = {
  place: Place;
  now: CampusNow;
  /** How far it is from the phone, when we know. */
  meters?: number;
  /** Fine print under everything, like who can get in. */
  note?: string;
};

/** One gym: the big line, where it is, today's and tomorrow's hours, and which schedule. */
export function GymCard({ place, now, meters, note }: GymCardProps) {
  // No hours for today is not the same as closed, so it gets its own line and no highlight.
  const known = hasHoursFor(place, now.date);
  const status = statusAt(place, now);
  const tomorrow = addDays(now.date, 1);
  const season = seasonOn(now.date);

  return (
    <PlaceHero
      name={place.name}
      line={known ? headline(status, now) : 'no hours for today'}
      open={known && status.open}
      where={place.spot && whereLine(place.spot.name, meters)}>
      {known && (
        <PairRows>
          <PairRow label="today" value={dayLine(place, now.date) ?? 'no hours'} state="now" />
          <PairRow label="tomorrow" value={dayLine(place, tomorrow) ?? 'no hours'} />
          {season != null && (
            <PairRow label="schedule" value={`${season.name}, through ${monthDay(season.to)}`} />
          )}
        </PairRows>
      )}
      {note != null && (
        <Txt variant="small" color="muted">
          {note}
        </Txt>
      )}
    </PlaceHero>
  );
}

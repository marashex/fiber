import { PairRow, PairRows, PlaceHero } from '@/components/place-hero';
import { Txt } from '@/components/txt';
import { whereLine } from '@/lib/geo';
import { dayLine, hasHoursFor, headline, type Place, statusAt, when } from '@/lib/hours';
import { addDays, type CampusNow } from '@/lib/time';

type LibraryCardProps = {
  place: Place;
  now: CampusNow;
  /** How far it is from the phone, when we know. */
  meters?: number;
  /** Show today's and tomorrow's hours under the line. For libraries whose hours move around. */
  showDays?: boolean;
  /** Fine print under everything, like how you get in. */
  note?: string;
};

/** One library: the big line, where it is, and optionally the next two days of hours. */
export function LibraryCard({ place, now, meters, showDays = false, note }: LibraryCardProps) {
  // No hours for today is not the same as closed, so it gets its own line and no highlight.
  const known = hasHoursFor(place, now.date);
  const status = statusAt(place, now);
  const tomorrow = addDays(now.date, 1);
  // "open 24 hours" leaves out when that ends. If we know, say so.
  const closes =
    status.open && status.allDay && !status.openEnded ? when(status.until, now) : undefined;

  return (
    <PlaceHero
      name={place.name}
      line={known ? headline(status, now) : 'no hours for today'}
      open={known && status.open}
      where={place.spot && whereLine(place.spot.name, meters)}>
      {showDays && known && (
        <PairRows>
          <PairRow label="today" value={dayLine(place, now.date) ?? 'no hours'} state="now" />
          <PairRow label="tomorrow" value={dayLine(place, tomorrow) ?? 'no hours'} />
          {closes != null && <PairRow label="closes" value={closes} />}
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

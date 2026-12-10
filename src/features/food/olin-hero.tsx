import { PairRow, PairRows, PlaceHero } from '@/components/place-hero';
import { Txt } from '@/components/txt';
import { whereLine } from '@/lib/geo';
import { headline, type Place, spansToday, spanState, statusAt } from '@/lib/hours';
import { type CampusNow, formatClock } from '@/lib/time';

type OlinHeroProps = {
  place: Place;
  now: CampusNow;
  /** How far it is from the phone, when we know. */
  meters?: number;
};

/**
 * The Olin Dining Hall gets the big line, because it is the one most people opened the app for.
 * Under it: where it is, then today's meals, with the past ones dimmed.
 */
export function OlinHero({ place, now, meters }: OlinHeroProps) {
  const status = statusAt(place, now);
  const spans = spansToday(place, now);

  return (
    <PlaceHero
      name={place.name}
      line={headline(status, now)}
      open={status.open}
      where={place.spot && whereLine(place.spot.name, meters)}>
      <PairRows>
        {spans.length === 0 ? (
          <Txt variant="small" color="muted">
            no meals today
          </Txt>
        ) : (
          spans.map((span) => (
            <PairRow
              key={`${span.label}-${span.start}`}
              label={span.label ?? 'open'}
              value={`${formatClock(span.start)} to ${formatClock(span.end)}`}
              state={spanState(span, now)}
            />
          ))
        )}
      </PairRows>
    </PlaceHero>
  );
}

import { Screen } from '@/components/screen';
import { Txt } from '@/components/txt';

/** A tab that exists but has nothing in it yet. Says what is missing and what comes first. */
export function NotBuilt({ title, missing, next }: { title: string; missing: string; next: string }) {
  return (
    <Screen title={title}>
      <Txt variant="headline">{missing}</Txt>
      <Txt color="muted">{next}</Txt>
    </Screen>
  );
}

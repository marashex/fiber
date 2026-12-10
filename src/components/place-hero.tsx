import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Mark } from '@/components/mark';
import { Txt } from '@/components/txt';
import { Spacing } from '@/constants/theme';

type PlaceHeroProps = {
  name: string;
  /** The one line: "dinner until 8pm". */
  line: string;
  /** Highlights the line. Only for "open right now". */
  open: boolean;
  /** Where it is, and how far when we know: "Campus Center, 0.2 mi away". */
  where?: string;
  /** Anything smaller that goes under the line, like today's hours. */
  children?: ReactNode;
};

/** A place that gets the big line: its name, the answer, where it is, then the details. */
export function PlaceHero({ name, line, open, where, children }: PlaceHeroProps) {
  return (
    <View style={styles.hero}>
      <View accessible accessibilityLabel={[name, line, where].filter(Boolean).join(', ')}>
        <Txt variant="bodyStrong">{name}</Txt>
        <Txt variant="headline" maxFontSizeMultiplier={1.4}>
          <Mark on={open}>{line}</Mark>
        </Txt>
        {where != null && (
          <Txt variant="small" color="muted">
            {where}
          </Txt>
        )}
      </View>
      {children}
    </View>
  );
}

type PairRowProps = {
  label: string;
  value: string;
  /** "now" is bold, "past" is dimmed. */
  state?: 'past' | 'now' | 'later';
};

/** A small two-column line under a hero: "lunch" on the left, "11:30am to 2pm" on the right. */
export function PairRow({ label, value, state = 'later' }: PairRowProps) {
  const variant = state === 'now' ? 'smallStrong' : 'small';
  const color = state === 'past' ? 'muted' : 'ink';
  return (
    <View
      style={styles.pair}
      accessible
      accessibilityLabel={`${label}, ${value}${state === 'now' ? ', now' : ''}`}>
      <Txt variant={variant} color={color}>
        {label}
      </Txt>
      <Txt variant={variant} color={color} style={styles.pairValue}>
        {value}
      </Txt>
    </View>
  );
}

/** The block that holds a hero's PairRows. */
export function PairRows({ children }: { children: ReactNode }) {
  return <View style={styles.pairs}>{children}</View>;
}

const styles = StyleSheet.create({
  hero: {
    gap: Spacing.three,
  },
  pairs: {
    gap: Spacing.one,
  },
  pair: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  pairValue: {
    flexShrink: 1,
    textAlign: 'right',
  },
});

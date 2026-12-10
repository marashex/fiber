import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Txt } from '@/components/txt';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type Choice<T extends string> = {
  value: T;
  /** The word on screen. */
  label: string;
  /** What a screen reader says for it: "show olin only". */
  hint: string;
};

type ChoicesProps<T extends string> = {
  options: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  /** A word in front that makes the choices read as a phrase: "from". */
  lead?: string;
};

// Checked once. Liquid Glass needs iOS 26. Everywhere else the track is a plain white pill.
const glass = isLiquidGlassAvailable();

/** Pick one of a few words, in one rounded track. The picked one is filled with ink. */
export function Choices<T extends string>({ options, value, onChange, lead }: ChoicesProps<T>) {
  const theme = useTheme();
  const segments = options.map((option) => {
    const selected = option.value === value;
    return (
      <Pressable
        key={option.value}
        onPress={() => onChange(option.value)}
        accessibilityRole="button"
        accessibilityLabel={option.hint}
        accessibilityState={{ selected }}
        style={({ pressed }) => [
          styles.segment,
          selected && { backgroundColor: theme.ink },
          pressed && styles.pressed,
        ]}>
        <Txt variant="bodyStrong" style={{ color: selected ? theme.paper : theme.muted }}>
          {option.label}
        </Txt>
      </Pressable>
    );
  });

  return (
    <View style={styles.row}>
      {lead != null && <Txt color="muted">{lead}</Txt>}
      <Track>{segments}</Track>
    </View>
  );
}

function Track({ children }: { children: ReactNode }) {
  const theme = useTheme();
  if (glass) {
    return (
      <GlassView isInteractive style={styles.track}>
        {children}
      </GlassView>
    );
  }
  return (
    <View
      style={[
        styles.track,
        { backgroundColor: theme.card, boxShadow: `0 4px 14px ${theme.shadow}` },
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  track: {
    flexDirection: 'row',
    padding: Spacing.one,
    borderRadius: 24,
    alignSelf: 'flex-start',
  },
  segment: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: 20,
  },
  pressed: {
    opacity: 0.6,
  },
});

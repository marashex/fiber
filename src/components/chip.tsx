import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Txt } from '@/components/txt';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ChipProps = {
  label: string;
  /** On or off. A chip that is on is filled with ink. Never yellow: yellow means "right now". */
  on: boolean;
  onPress: () => void;
  /** What a screen reader says it does: "show only places that are open now". */
  hint: string;
};

// Checked once. Liquid Glass needs iOS 26. Everywhere else the chip is a plain outlined pill.
const glass = isLiquidGlassAvailable();

/** A small round toggle for a list: "open now", "nearest". */
export function Chip({ label, on, onPress, hint }: ChipProps) {
  const theme = useTheme();
  const text = (
    <Txt variant="smallStrong" style={{ color: on ? theme.paper : theme.ink }}>
      {label}
    </Txt>
  );

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityHint={hint}
      hitSlop={Spacing.one}
      style={({ pressed }) => pressed && styles.pressed}>
      {glass ? (
        <GlassView
          isInteractive
          tintColor={on ? theme.ink : undefined}
          style={styles.chip}>
          {text}
        </GlassView>
      ) : (
        <View
          style={[
            styles.chip,
            styles.outlined,
            {
              borderColor: on ? theme.ink : theme.rule,
              backgroundColor: on ? theme.ink : theme.card,
            },
          ]}>
          {text}
        </View>
      )}
    </Pressable>
  );
}

/** A row of chips. */
export function ChipRow({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: 18,
  },
  outlined: {
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  pressed: {
    opacity: 0.6,
  },
});

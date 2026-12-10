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

/** Pick one of a few words. The picked one is underlined. */
export function Choices<T extends string>({ options, value, onChange, lead }: ChoicesProps<T>) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      {lead != null && (
        <Txt color="muted" style={styles.lead}>
          {lead}
        </Txt>
      )}
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="button"
            accessibilityLabel={option.hint}
            accessibilityState={{ selected }}
            hitSlop={Spacing.two}
            style={({ pressed }) => [
              styles.choice,
              selected && { borderBottomColor: theme.ink },
              pressed && styles.pressed,
            ]}>
            <Txt variant={selected ? 'bodyStrong' : 'body'} color={selected ? 'ink' : 'muted'}>
              {option.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: Spacing.four,
  },
  lead: {
    paddingTop: Spacing.two,
  },
  choice: {
    paddingTop: Spacing.two,
    paddingBottom: Spacing.two - Spacing.half,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  pressed: {
    opacity: 0.6,
  },
});

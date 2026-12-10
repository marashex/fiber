import { Pressable, StyleSheet, View } from 'react-native';

import { Txt } from '@/components/txt';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type CampusChoice = 'all' | 'olin' | 'babson';

const CHOICES: CampusChoice[] = ['all', 'olin', 'babson'];

type CampusFilterProps = {
  value: CampusChoice;
  onChange: (choice: CampusChoice) => void;
};

export function CampusFilter({ value, onChange }: CampusFilterProps) {
  const theme = useTheme();
  return (
    <View style={styles.filter}>
      {CHOICES.map((choice) => {
        const selected = choice === value;
        return (
          <Pressable
            key={choice}
            onPress={() => onChange(choice)}
            accessibilityRole="button"
            accessibilityLabel={choice === 'all' ? 'show all campuses' : `show ${choice} only`}
            accessibilityState={{ selected }}
            hitSlop={Spacing.two}
            style={({ pressed }) => [
              styles.choice,
              selected && { borderBottomColor: theme.ink },
              pressed && styles.pressed,
            ]}>
            <Txt variant={selected ? 'bodyStrong' : 'body'} color={selected ? 'ink' : 'muted'}>
              {choice}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  filter: {
    flexDirection: 'row',
    gap: Spacing.four,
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

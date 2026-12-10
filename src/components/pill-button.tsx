import type { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { Icon } from '@/components/icon';
import { Txt } from '@/components/txt';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type PillButtonProps = {
  children: string;
  onPress: () => void;
  /** What a screen reader says it does: "asks for your location". */
  hint: string;
  icon: ComponentProps<typeof Icon>['name'];
  role?: 'button' | 'link';
};

/** A small rounded white button with an icon in front: "show how far away each place is". */
export function PillButton({ children, onPress, hint, icon, role = 'button' }: PillButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={role}
      accessibilityHint={hint}
      hitSlop={Spacing.one}
      style={({ pressed }) => [
        styles.pill,
        { backgroundColor: theme.card, boxShadow: `0 4px 14px ${theme.shadow}` },
        pressed && styles.pressed,
      ]}>
      <Icon name={icon} size={16} color="ink" />
      <Txt variant="smallStrong">{children}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 40,
    paddingHorizontal: Spacing.three,
    borderRadius: 20,
  },
  pressed: {
    opacity: 0.6,
  },
});

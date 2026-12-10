import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';

import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type IconProps = {
  /** The SF Symbol on iOS, the Material Symbol on Android and web. */
  name: ComponentProps<typeof SymbolView>['name'];
  size?: number;
  color?: ThemeColor;
};

/** A small icon in a theme color. Decoration only, so screen readers skip it. */
export function Icon({ name, size = 16, color = 'muted' }: IconProps) {
  const theme = useTheme();
  return (
    <SymbolView
      name={name}
      size={size}
      tintColor={theme[color]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

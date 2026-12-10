import { StyleSheet, Text, type TextProps } from 'react-native';

import { type ThemeColor, Type } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TxtProps = TextProps & {
  variant?: keyof typeof styles;
  color?: ThemeColor;
};

/** Text in the app's type scale. Use this instead of a bare Text. */
export function Txt({ variant = 'body', color = 'ink', style, ...rest }: TxtProps) {
  const theme = useTheme();
  return <Text style={[styles[variant], { color: theme[color] }, style]} {...rest} />;
}

const styles = StyleSheet.create({
  /** Screen names. */
  title: {
    fontFamily: Type.extrabold,
    fontSize: 36,
    lineHeight: 40,
    letterSpacing: -0.5,
  },
  /** The one line that answers the question. */
  headline: {
    fontFamily: Type.bold,
    fontSize: 30,
    lineHeight: 38,
    letterSpacing: -0.3,
  },
  body: {
    fontFamily: Type.regular,
    fontSize: 17,
    lineHeight: 24,
  },
  bodyStrong: {
    fontFamily: Type.semibold,
    fontSize: 17,
    lineHeight: 24,
  },
  small: {
    fontFamily: Type.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  smallStrong: {
    fontFamily: Type.semibold,
    fontSize: 14,
    lineHeight: 20,
  },
});

import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Txt } from '@/components/txt';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Where the data comes from and what it can't promise, at the foot of a screen. One quiet
 * block under a rule, so it is there for anyone who looks and out of the way for everyone else.
 */
export function FinePrint({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.block, { borderTopColor: theme.rule }]}>
      <View style={styles.heading}>
        <Icon name={{ ios: 'info.circle', android: 'info', web: 'info' }} size={14} />
        <Txt variant="smallStrong" color="muted">
          about this data
        </Txt>
      </View>
      {children}
    </View>
  );
}

/** One paragraph of fine print. */
export function Note({ children }: { children: ReactNode }) {
  return (
    <Txt variant="small" color="muted">
      {children}
    </Txt>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: Spacing.two,
    paddingTop: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + Spacing.half,
  },
});

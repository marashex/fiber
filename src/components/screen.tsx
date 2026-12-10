import type { ReactElement, ReactNode } from 'react';
import { Platform, type RefreshControlProps, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Txt } from '@/components/txt';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ScreenProps = {
  title: string;
  children: ReactNode;
  refreshControl?: ReactElement<RefreshControlProps>;
};

/**
 * A scrolling tab screen with its name at the top.
 *
 * The inset handling follows the Expo template: native tabs float over the content, so iOS
 * gets content insets and Android gets padding. Keep the ScrollView as the outermost view,
 * or the tab bar loses scroll-to-top and its scroll-edge behavior.
 */
export function Screen({ title, children, refreshControl }: ScreenProps) {
  const theme = useTheme();
  const safeAreaInsets = useSafeAreaInsets();
  const insets = {
    ...safeAreaInsets,
    bottom: safeAreaInsets.bottom + BottomTabInset + Spacing.three,
  };

  const contentPlatformStyle = Platform.select({
    android: {
      paddingTop: insets.top,
      paddingLeft: insets.left,
      paddingRight: insets.right,
      paddingBottom: insets.bottom,
    },
    web: {
      paddingTop: Spacing.six + Spacing.three,
      paddingBottom: Spacing.four,
    },
  });

  return (
    <ScrollView
      style={[styles.scrollView, { backgroundColor: theme.paper }]}
      contentInset={insets}
      contentContainerStyle={[styles.contentContainer, contentPlatformStyle]}
      refreshControl={refreshControl}>
      <View style={styles.column}>
        <Txt variant="title" accessibilityRole="header">
          {title}
        </Txt>
        {children}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  column: {
    flexGrow: 1,
    flexShrink: 1,
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    gap: Spacing.four,
  },
});

import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Txt } from '@/components/txt';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ScreenProps = {
  title: string;
  /** A quiet line under the title, like today's date. */
  subtitle?: string;
  children: ReactNode;
};

/**
 * A scrolling page with its name at the top. The tab bar sits over the top of the page, so
 * the content starts below it.
 */
export function Screen({ title, subtitle, children }: ScreenProps) {
  const theme = useTheme();
  return (
    <ScrollView
      style={[styles.scrollView, { backgroundColor: theme.paper }]}
      contentContainerStyle={styles.contentContainer}>
      <View style={styles.column}>
        <View>
          {subtitle != null && (
            <Txt variant="smallStrong" color="muted">
              {subtitle}
            </Txt>
          )}
          <Txt variant="title" accessibilityRole="header">
            {title}
          </Txt>
        </View>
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
    paddingTop: Spacing.six + Spacing.three,
    paddingBottom: Spacing.five,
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

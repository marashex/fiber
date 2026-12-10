import {
  TabList,
  type TabListProps,
  Tabs,
  TabSlot,
  TabTrigger,
  type TabTriggerSlotProps,
} from 'expo-router/ui';
import { Pressable, type PressableProps, StyleSheet, View } from 'react-native';

import { Txt } from '@/components/txt';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * The tab bar across the top of the site.
 * To add a tab: add a file in src/app, then a trigger here.
 */
export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <WebTabList>
          <TabTrigger name="food" href="/" asChild>
            <TabButton>food</TabButton>
          </TabTrigger>
          <TabTrigger name="transit" href="/transit" asChild>
            <TabButton>transit</TabButton>
          </TabTrigger>
          <TabTrigger name="gym" href="/gym" asChild>
            <TabButton>gym</TabButton>
          </TabTrigger>
          <TabTrigger name="study" href="/study" asChild>
            <TabButton>study</TabButton>
          </TabTrigger>
          <TabTrigger name="shops" href="/shops" asChild>
            <TabButton>shops</TabButton>
          </TabTrigger>
        </WebTabList>
      </TabList>
    </Tabs>
  );
}

function TabButton({ children, isFocused, ...props }: TabTriggerSlotProps) {
  const theme = useTheme();
  return (
    <Pressable
      // The slot's ref type and Pressable's disagree in this SDK's typings. They match at runtime.
      {...(props as PressableProps)}
      style={({ pressed }) => [
        styles.tab,
        isFocused && { borderBottomColor: theme.ink },
        pressed && styles.pressed,
      ]}>
      <Txt variant={isFocused ? 'bodyStrong' : 'body'} color={isFocused ? 'ink' : 'muted'}>
        {children}
      </Txt>
    </Pressable>
  );
}

function WebTabList(props: TabListProps) {
  const theme = useTheme();
  return (
    <View
      {...props}
      style={[styles.bar, { backgroundColor: theme.paper, borderBottomColor: theme.rule }]}>
      <View style={styles.inner}>{props.children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    top: 0,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  inner: {
    flexGrow: 1,
    flexDirection: 'row',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
    gap: Spacing.four,
  },
  tab: {
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two + Spacing.half,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  pressed: {
    opacity: 0.6,
  },
});

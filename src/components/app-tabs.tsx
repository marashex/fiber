import { NativeTabs } from 'expo-router/native-tabs';

import { useTheme } from '@/hooks/use-theme';

/**
 * The tab bar on iOS and Android. It is the platform's own tab bar, so it looks and
 * behaves the way each phone expects. The web version is in app-tabs.web.tsx.
 *
 * To add a tab: add a file in src/app, then a Trigger here and in the web file.
 * Android allows five tabs at most.
 */
export default function AppTabs() {
  const theme = useTheme();

  return (
    <NativeTabs
      backgroundColor={theme.paper}
      indicatorColor={theme.rule}
      tintColor={theme.ink}
      labelStyle={{ selected: { color: theme.ink } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>food</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="fork.knife" md="restaurant" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="transit">
        <NativeTabs.Trigger.Label>transit</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="bus" md="directions_bus" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="gym">
        <NativeTabs.Trigger.Label>gym</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="dumbbell" md="fitness_center" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="study">
        <NativeTabs.Trigger.Label>study</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="books.vertical" md="local_library" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

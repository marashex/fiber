import { Linking, Platform, StyleSheet, View } from 'react-native';

import { Note } from '@/components/fine-print';
import { PillButton } from '@/components/pill-button';
import { Txt } from '@/components/txt';
import { Spacing } from '@/constants/theme';

import { enableLocation } from './store';
import { useLocation } from './use-location';

/**
 * The one line about location, for the top of a screen that shows distances. It offers them,
 * or says why they are missing. When distances are showing, it says nothing.
 */
export function LocationLine() {
  const location = useLocation();

  switch (location.status) {
    case 'checking':
    case 'on':
      return null;

    case 'off':
      return location.canAsk ? (
        <PillButton
          onPress={() => void enableLocation()}
          hint="asks for your location"
          icon={{ ios: 'location.fill', android: 'near_me', web: 'near_me' }}>
          show how far away each place is
        </PillButton>
      ) : (
        <View style={styles.stack}>
          <Txt variant="small" color="muted">
            location is off for this app, so there are no distances.
          </Txt>
          <SettingsLink />
        </View>
      );

    case 'finding':
      return (
        <Txt variant="small" color="muted">
          finding where you are
        </Txt>
      );

    case 'rough':
      return (
        <View style={styles.stack}>
          <Txt variant="small" color="muted">
            your phone is only sharing a rough location, which is too vague for distances. turn on
            precise location to see them.
          </Txt>
          <SettingsLink />
        </View>
      );

    case 'failed':
      return (
        <Txt variant="small" color="muted">
          couldn&apos;t find where you are. pull down to try again.
        </Txt>
      );
  }
}

/**
 * The fine print for a screen that is showing distances, for inside a FinePrint. Says nothing
 * when it is not. Keep the OpenStreetMap credit: its license asks for it.
 */
export function DistanceNote() {
  const location = useLocation();
  if (location.status !== 'on') return null;
  return (
    <Note>
      distances are straight lines from your phone to the middle of each building, not walking
      routes. building positions © OpenStreetMap contributors.
    </Note>
  );
}

function SettingsLink() {
  // A browser has no settings screen to open.
  if (Platform.OS === 'web') return null;
  return (
    <PillButton
      onPress={() => void Linking.openSettings().catch(() => {})}
      hint="opens this app's settings"
      icon={{ ios: 'gearshape', android: 'settings', web: 'settings' }}>
      open settings
    </PillButton>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: Spacing.two,
  },
});

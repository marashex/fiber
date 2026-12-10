import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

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
        <LinkLine onPress={() => void enableLocation()} hint="asks for your location">
          show how far away each place is
        </LinkLine>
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

/** The fine print for a screen that is showing distances. Says nothing when it is not. */
export function DistanceNote() {
  const location = useLocation();
  if (location.status !== 'on') return null;
  return (
    <Txt variant="small" color="muted">
      distances are straight lines from your phone to the middle of each building, not walking
      routes. building positions © OpenStreetMap contributors.
    </Txt>
  );
}

function SettingsLink() {
  // A browser has no settings screen to open.
  if (Platform.OS === 'web') return null;
  return (
    <LinkLine
      onPress={() => void Linking.openSettings().catch(() => {})}
      hint="opens this app's settings">
      open settings
    </LinkLine>
  );
}

function LinkLine({
  children,
  onPress,
  hint,
}: {
  children: string;
  onPress: () => void;
  hint: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint={hint}
      hitSlop={Spacing.two}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
      <Txt variant="bodyStrong" style={styles.linkText}>
        {children}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: Spacing.two,
  },
  link: {
    alignSelf: 'flex-start',
  },
  linkText: {
    textDecorationLine: 'underline',
  },
  pressed: {
    opacity: 0.6,
  },
});

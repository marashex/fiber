import { StyleSheet, View } from 'react-native';

import { Note } from '@/components/fine-print';
import { PillButton } from '@/components/pill-button';
import { Txt } from '@/components/txt';
import { Spacing } from '@/constants/theme';

import { enableLocation, refreshLocation } from './store';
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
        <Txt variant="small" color="muted">
          location is blocked for this site, so there are no distances. you can allow it in your
          browser&apos;s site settings.
        </Txt>
      );

    case 'finding':
      return (
        <Txt variant="small" color="muted">
          finding where you are
        </Txt>
      );

    case 'rough':
      return (
        <Txt variant="small" color="muted">
          your browser is only sharing a rough location, which is too vague for distances.
        </Txt>
      );

    case 'failed':
      return (
        <View style={styles.stack}>
          <Txt variant="small" color="muted">
            couldn&apos;t find where you are.
          </Txt>
          <PillButton
            onPress={() => void refreshLocation()}
            hint="looks for your location again"
            icon={{ ios: 'arrow.clockwise', android: 'refresh', web: 'refresh' }}>
            try again
          </PillButton>
        </View>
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
      distances are straight lines from you to the middle of each building, not walking
      routes. building positions © OpenStreetMap contributors.
    </Note>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: Spacing.two,
  },
});

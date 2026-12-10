import type { ReactNode } from 'react';
import { Text } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

/**
 * The "right now" signal. Wrap the words that say something is happening now: a place is open,
 * a shuttle is about to leave. They turn green, with a dot in front.
 * It goes inside a Txt, so it takes that Txt's size and wraps with it.
 */
export function Mark({ on = true, children }: { on?: boolean; children: ReactNode }) {
  const theme = useTheme();
  if (!on) return <>{children}</>;
  return (
    <Text style={{ color: theme.now }}>
      {'\u25CF\u00A0'}
      {children}
    </Text>
  );
}

import type { ReactNode } from 'react';
import { Text } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

/**
 * The highlighter. Wrap the words that say something is happening right now: a place is
 * open, a shuttle is about to leave.
 * It goes inside a Txt, so the stroke follows the text and wraps with it.
 */
export function Mark({ on = true, children }: { on?: boolean; children: ReactNode }) {
  const theme = useTheme();
  if (!on) return <>{children}</>;
  return (
    <Text style={{ backgroundColor: theme.highlighter, color: theme.onHighlighter }}>
      {' '}
      {children}
      {' '}
    </Text>
  );
}

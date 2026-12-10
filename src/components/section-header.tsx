import { StyleSheet, View } from 'react-native';

import { Txt } from '@/components/txt';

/** A group's name on the left, a short count or note on the right: "Babson", "12 of 16 open". */
export function SectionHeader({ title, aside }: { title: string; aside?: string }) {
  return (
    <View style={styles.row} accessibilityRole="header" accessible>
      <Txt variant="bodyStrong">{title}</Txt>
      {aside != null && (
        <Txt variant="small" color="muted">
          {aside}
        </Txt>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
});

import { Linking, StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { PillButton } from '@/components/pill-button';
import { Txt } from '@/components/txt';
import { Spacing } from '@/constants/theme';
import type { InfoSection } from '@/lib/trainings';

export const openLink = (url: string) => void Linking.openURL(url).catch(() => {});

/**
 * The descriptions written on a tab: what each training covers, how long, what to bring.
 * `tabMaterials` is the link already shown for the whole tab, so it isn't repeated.
 */
export function InfoCard({
  sections,
  tabMaterials,
}: {
  sections: InfoSection[];
  tabMaterials: string;
}) {
  return (
    <Card>
      {sections.map((section, i) => (
        <View key={`${section.type}-${i}`} style={styles.section}>
          {section.type !== '' && <Txt variant="bodyStrong">{section.type}</Txt>}
          {section.lines.map((line, j) =>
            line.url ? (
              <Txt
                key={j}
                variant="small"
                accessibilityRole="link"
                onPress={() => openLink(line.url)}
                style={styles.link}>
                {line.text}
              </Txt>
            ) : (
              <Txt key={j} variant="small" color="muted">
                {line.text}
              </Txt>
            )
          )}
          {section.materials !== '' && section.materials !== tabMaterials && (
            <PillButton
              icon={{ ios: 'arrow.up.right', android: 'open_in_new', web: 'open_in_new' }}
              role="link"
              hint="opens the list of materials to bring"
              onPress={() => openLink(section.materials)}>
              needed materials
            </PillButton>
          )}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.one,
    paddingVertical: Spacing.one,
  },
  link: {
    textDecorationLine: 'underline',
  },
});

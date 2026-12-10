import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { Chip, ChipRow } from '@/components/chip';
import { FinePrint, Note } from '@/components/fine-print';
import { Icon } from '@/components/icon';
import { PillButton } from '@/components/pill-button';
import { Screen } from '@/components/screen';
import { SectionHeader } from '@/components/section-header';
import { Txt } from '@/components/txt';
import { Spacing } from '@/constants/theme';
import { InfoCard, openLink } from '@/features/shops/info-card';
import { openSheetFile, toggleStar, useSheet, useStars } from '@/features/shops/store';
import { TrainingRow } from '@/features/shops/training-row';
import { useCampusNow } from '@/hooks/use-campus-now';
import { campusNow, formatClock, longDate } from '@/lib/time';
import { readShopTab, type ShopTab } from '@/lib/trainings';

const OPEN_FILE_ICON = {
  ios: 'doc.badge.plus',
  android: 'upload_file',
  web: 'upload_file',
} as const;

export default function ShopsScreen() {
  const now = useCampusNow();
  const { state, previous } = useSheet();
  const stars = useStars();
  const [picked, setPicked] = useState('');
  const [openOnly, setOpenOnly] = useState(true);
  const [starredOnly, setStarredOnly] = useState(false);

  const sheet = state.status === 'read' ? state : previous;
  const shops = useMemo<ShopTab[]>(
    () => (sheet ? sheet.tabs.map((tab) => readShopTab(tab, now)) : []),
    [sheet, now]
  );
  const openCount = (shop: ShopTab) => shop.trainings.filter((t) => t.open).length;
  // The picked tab, else the first with an open spot, else the first.
  const shop =
    shops.find((s) => s.name === picked) ?? shops.find((s) => openCount(s) > 0) ?? shops[0];

  const shown = (shop?.trainings ?? [])
    .filter((t) => (!openOnly || t.open) && (!starredOnly || stars.has(t.key)))
    .sort((a, b) => Number(stars.has(b.key)) - Number(stars.has(a.key)));

  return (
    <Screen title="shops" subtitle={longDate(now.date)}>
      {state.status === 'failed' && (
        <Card>
          <View style={styles.heading}>
            <Icon
              name={{ ios: 'exclamationmark.circle', android: 'error', web: 'error' }}
              color="ink"
            />
            <Txt variant="smallStrong">heads up</Txt>
          </View>
          <Txt variant="small">
            couldn&apos;t read {state.fileName} as a spreadsheet. download the sheet again as an
            .xlsx file and open that.
            {previous ? ' still showing the copy you opened before.' : ''}
          </Txt>
        </Card>
      )}

      {!sheet ? (
        <Card>
          <Txt variant="bodyStrong">Olin Shop training</Txt>
          <Txt>
            see which shop trainings have open spots. download the training sheet from the Olin Shop
            Training SharePoint site as an .xlsx file, then open it here.
          </Txt>
          <PillButton
            icon={OPEN_FILE_ICON}
            hint="picks a downloaded copy of the training sheet"
            onPress={openSheetFile}>
            {state.status === 'reading' ? 'reading the sheet' : 'open a sheet file'}
          </PillButton>
        </Card>
      ) : (
        <>
          <View style={styles.controls}>
            <View style={styles.source}>
              <Txt variant="small" color="muted">
                from {sheet.fileName}, opened {formatClock(campusNow(sheet.openedAt).minutes)}
              </Txt>
              <PillButton
                icon={OPEN_FILE_ICON}
                hint="picks a newer copy of the training sheet"
                onPress={openSheetFile}>
                {state.status === 'reading' ? 'reading the sheet' : 'open a newer copy'}
              </PillButton>
            </View>
            <ChipRow>
              {shops.map((s) => (
                <Chip
                  key={s.name}
                  label={s.hasDates ? `${s.name}, ${openCount(s)} open` : s.name}
                  on={s === shop}
                  onPress={() => setPicked(s.name)}
                  hint={`shows the ${s.name} tab`}
                />
              ))}
            </ChipRow>
            <ChipRow>
              <Chip
                label="open only"
                on={openOnly}
                onPress={() => setOpenOnly(!openOnly)}
                hint="hides times that are full"
              />
              <Chip
                label="starred only"
                on={starredOnly}
                onPress={() => setStarredOnly(!starredOnly)}
                hint="shows only the times you starred"
              />
            </ChipRow>
          </View>

          {shop && (
            <View style={styles.section}>
              <SectionHeader
                title={shop.name}
                aside={
                  shop.hasDates
                    ? `${openCount(shop)} of ${shop.trainings.length} upcoming open`
                    : undefined
                }
              />
              <Card>
                {!shop.hasDates ? (
                  <Txt variant="small" color="muted">
                    no dated sign-up times on this tab. it may only describe the trainings, or its
                    layout wasn&apos;t understood. check the sheet itself.
                  </Txt>
                ) : shown.length === 0 ? (
                  <Txt variant="small" color="muted">
                    {shop.trainings.length === 0
                      ? 'no upcoming times on this tab.'
                      : 'nothing to show with these filters.'}
                  </Txt>
                ) : (
                  shown.map((training) => (
                    <TrainingRow
                      key={training.key}
                      training={training}
                      starred={stars.has(training.key)}
                      onStar={() => toggleStar(training.key)}
                    />
                  ))
                )}
              </Card>
              {shop.materials !== '' && (
                <PillButton
                  icon={{ ios: 'arrow.up.right', android: 'open_in_new', web: 'open_in_new' }}
                  role="link"
                  hint="opens the list of materials to bring"
                  onPress={() => openLink(shop.materials)}>
                  needed materials
                </PillButton>
              )}
            </View>
          )}

          {shop && shop.info.length > 0 && (
            <View style={styles.section}>
              <SectionHeader title="about these trainings" />
              <InfoCard sections={shop.info} tabMaterials={shop.materials} />
            </View>
          )}
        </>
      )}

      <FinePrint>
        <Note>
          spots come from the copy of the sheet you opened, not from SharePoint, so they&apos;re
          only as fresh as that file. open a newer copy to update them.
        </Note>
        <Note>
          the file is read in this browser and never sent anywhere. it&apos;s forgotten when the
          page closes. stars stay in this browser.
        </Note>
        <Note>
          columns are guessed from each tab&apos;s headers, so a tab laid out a new way can read
          wrong. check the sheet before you go.
        </Note>
        <Note>
          for live checks and alerts when spots open, the shop tracker Chrome extension reads the
          sheet straight from SharePoint. it lives in this site&apos;s code, under
          extensions/shop-tracker.
        </Note>
      </FinePrint>
    </Screen>
  );
}

const styles = StyleSheet.create({
  controls: {
    gap: Spacing.three,
  },
  source: {
    gap: Spacing.two,
  },
  section: {
    gap: Spacing.three,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + Spacing.half,
  },
});

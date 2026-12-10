import { useEffect, useMemo, useState } from 'react';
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
import { toggleStar, useStars } from '@/features/shops/store';
import { TrainingRow } from '@/features/shops/training-row';
import { useCampusNow } from '@/hooks/use-campus-now';
import { useSource } from '@/hooks/use-source';
import { type CampusNow, campusNow, formatClock, longDate, monthDay } from '@/lib/time';
import { minutesSince, type ShopTab, upcoming } from '@/lib/trainings';
import { loadShops, SHEET_URL, STALE_MS } from '@/sources/shops';

/** While the tab is open, look for a newer copy this often. */
const REFRESH_MS = 5 * 60_000;
const RETRY_ICON = { ios: 'arrow.clockwise', android: 'refresh', web: 'refresh' } as const;

/** "3:42pm", or "Dec 12, 3:42pm" when it wasn't today. */
function stamp(at: CampusNow, now: CampusNow): string {
  const time = formatClock(at.minutes);
  return at.date === now.date ? time : `${monthDay(at.date)}, ${time}`;
}

export default function ShopsScreen() {
  const now = useCampusNow();
  const { result, refresh, refreshing } = useSource(loadShops, now.date);
  const stars = useStars();
  const [picked, setPicked] = useState('');
  const [openOnly, setOpenOnly] = useState(true);
  const [starredOnly, setStarredOnly] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => void refresh(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  const feed = result && result.source !== 'none' ? result.feed : null;
  const shops = useMemo<ShopTab[]>(
    () => (feed?.tabs ?? []).map((tab) => ({ ...tab, trainings: upcoming(tab.trainings, now) })),
    [feed, now]
  );
  const openCount = (shop: ShopTab) => shop.trainings.filter((t) => t.open).length;
  // The picked tab, else the first with an open spot, else the first.
  const shop =
    shops.find((s) => s.name === picked) ?? shops.find((s) => openCount(s) > 0) ?? shops[0];
  const shown = (shop?.trainings ?? [])
    .filter((t) => (!openOnly || t.open) && (!starredOnly || stars.has(t.key)))
    .sort((a, b) => Number(stars.has(b.key)) - Number(stars.has(a.key)));

  const checked = feed ? campusNow(new Date(feed.checkedAt)) : null;
  const stale = checked != null && minutesSince(checked, now) * 60_000 > STALE_MS;
  const retry = (
    <PillButton icon={RETRY_ICON} hint="looks for the training times again" onPress={refresh}>
      {refreshing ? 'trying again' : 'try again'}
    </PillButton>
  );
  const openSheet = (
    <PillButton
      icon={{ ios: 'arrow.up.right', android: 'open_in_new', web: 'open_in_new' }}
      role="link"
      hint="opens the Olin Shop training sheet, which needs an Olin login"
      onPress={() => openLink(SHEET_URL)}>
      open the training sheet
    </PillButton>
  );

  return (
    <Screen title="shops" subtitle={longDate(now.date)}>
      {result == null && (
        <Card>
          <Txt variant="bodyStrong">Olin Shop training</Txt>
          <Txt variant="small" color="muted">
            loading training times
          </Txt>
        </Card>
      )}

      {result?.source === 'none' && (
        <Card>
          <Txt variant="bodyStrong">Olin Shop training</Txt>
          <Txt>
            training times aren&apos;t available right now. the shop tracker may not have published
            them yet, or the site couldn&apos;t reach them. the sheet itself opens with an Olin
            login.
          </Txt>
          {openSheet}
          {retry}
        </Card>
      )}

      {feed && checked && (
        <>
          {(result?.source === 'saved' || stale) && (
            <Card>
              <View style={styles.heading}>
                <Icon
                  name={{ ios: 'exclamationmark.circle', android: 'error', web: 'error' }}
                  color="ink"
                />
                <Txt variant="smallStrong">heads up</Txt>
              </View>
              {result?.source === 'saved' && (
                <Txt variant="small">
                  couldn&apos;t reach the training times, so this is the copy this browser saved.
                </Txt>
              )}
              {stale && (
                <Txt variant="small">
                  the sheet hasn&apos;t been checked since {stamp(checked, now)}, so spots may have
                  changed. check the sheet before you go.
                </Txt>
              )}
              {openSheet}
              {result?.source === 'saved' && retry}
            </Card>
          )}

          <View style={styles.controls}>
            <Txt variant="small" color="muted">
              from the Olin Shop training sheet, checked {stamp(checked, now)}
            </Txt>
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
          the training sheet needs an Olin login, so this site can&apos;t read it. the shop tracker
          Chrome extension reads it and publishes a copy here, when the sheet changes and every half
          hour otherwise. spots can be a few minutes behind the sheet.
        </Note>
        <Note>
          the copy has times, spots, trainers and descriptions only. who signed up is never
          published.
        </Note>
        <Note>
          columns are guessed from each tab&apos;s headers, so a tab laid out a new way can read
          wrong. check the sheet before you go. stars stay in this browser.
        </Note>
      </FinePrint>
    </Screen>
  );
}

const styles = StyleSheet.create({
  controls: {
    gap: Spacing.three,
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

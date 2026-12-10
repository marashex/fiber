# oneliner

Olin's version of BearTrak. Everything on campus, one line each.

Status: food, transit, gym and study work. Data check done 2026-12-05, gym dates added 2026-12-10. "Checked" below means the page or request was loaded that day. "Not confirmed" means not tested.

## What it does

- **food**: is the dining hall open, at Olin and at Babson (filter by campus)
- **transit**: the BOW shuttle, plus connections at Babson and Wellesley
- **gym**: Babson's LGRAC hours. How packed it is waits for a real source.
- **study**: libraries
- food, gym and study say where each place is, and how far it is from you once location is on
- ships on iOS and Android

## Run it

Needs Node 22.13 or newer (24.3+ also works).

    npm install
    npx expo start

Then scan the QR code with Expo Go on a phone, or press `i` for the iOS simulator or `a` for an Android emulator. The project is on Expo SDK 58, so Expo Go has to be the SDK 58 version.

Other commands: `npm test`, `npm run typecheck`, `npm run lint`.

Run `npm install` again whenever `package.json` changes.

## What's built

- **food**: works. The Olin Dining Hall gets the big line and today's meals. Babson gets one line per place, grouped by building, with the buildings that have something open first. Filter by campus at the top.
- **transit**: works, from the timetable only. Pick Olin, Babson or Wellesley. It shows the next BOW shuttle, the stops it makes after that, and the rest of the day's departures. Nothing is tracked.
- **study**: works. Olin Library (always open) and Babson's Horn Library (live hours, with today and tomorrow).
- **layout** (2026-12-10, after BearTrak's structure, kept to oneliner's look): groups of rows sit on rounded cards. Food has two chips, "open now" (hides what is closed) and "nearest" (puts the nearest building first, and asks for location if it is off). On iOS 26 the chips and the pickers (campus, shuttle stop) use Liquid Glass through `expo-glass-effect`. Elsewhere they are white pills. The colors are blue paper, navy ink and white cards with a soft shadow, in light and dark. The stops after the next shuttle are drawn as a line with a dot per stop. Each screen shows the campus date under its title. Sections have a header with a count ("15 of 16 open"), shuttle times sit in small cells, warnings about the data go in a "heads up" card, and notes about sources go in one "about this data" block at the foot of the screen. Icons come from `expo-symbols`: SF Symbols on iOS, and Material Symbols on Android and web from a font bundled in the app, so they make no network requests.
- **gym**: works, from posted hours only. Babson's LGRAC, with today's and tomorrow's hours and which schedule is on (term or break). See "Gym" below.
- **distances**: food, gym and study name the building each place is in. Tap "show how far away each place is" and they also say how far it is from you. See "Location and distances" below.

Where things are:

- `data/olin-dining.json`: Olin's posted hours. Edit this when the sign changes.
- `data/babson-dining.json`: Babson's usual hours, shown only when the live schedule fails to load.
- `data/bow-shuttle.json`: the BOW timetable. Edit this when the schedule changes. Read its notes first.
- `data/horn-library.json`: Horn Library's published calendar through June 2027, shown only when the live feed fails to load.
- `data/gym.json`: LGRAC's two schedules and the dates each one applies. Read its notes first.
- `data/places.json`: where the buildings are, and what the app calls them.
- `src/lib/`: the open/closed logic, the shuttle logic, distances and the campus clock. Plain functions with tests.
- `src/sources/`: one file per data source. Dining and library sources turn their data into the same `Place` shape.
- `src/features/`: the pieces of each screen, plus `location/` for where the phone is.
- `src/app/`: one file per tab. `src/components/app-tabs.tsx` is the tab bar.
- `src/lib/order.ts`: which order the Babson buildings go in (open first, or nearest first).
- `src/constants/theme.ts`: colors and type. Blue paper, navy ink, white cards. Green text with a dot in front means "right now" (a place that is open, a shuttle about to leave) and nothing else.

Checked so far (2026-12-10): type-check, lint and 130 unit tests pass, Expo's doctor reports no issues, and the iOS, Android and web bundles build.

Checked in the iOS simulator (iPhone 17, iOS 26.5, Expo Go), 2026-12-10: the app starts, the food tab shows Babson's live schedule (no fallback note), and with location granted and the simulator placed on Olin's campus, the food tab shows distances that match a hand calculation ("200 ft" to the Campus Center, "0.3 mi" to Trim Hall). The simulator uses the Mac's network, so this says the feed answers a Mac, not a phone. Permission was granted with `simctl`, so the prompt itself was not seen. After the layout change, the transit tab was also seen in the simulator, with the stop line. The food tab's chips, and Liquid Glass in particular, were not seen on iOS, because nothing could tap there. All four tabs were looked at in a desktop browser, where the chips are outlined pills. In the browser, Babson's dining schedule does not load and the fallback note shows. LibCal does load there.

Not confirmed: anything on a real phone. That covers the location prompt, distances on a phone, whether a phone can reach Babson's dining schedule and the library feed, and the fallback notes when it can't. When a feed can't be reached, the app shows saved hours and says so.

The app icon and splash screen are still Expo's placeholders.

## Data check, short version

| feature | campus | source | verdict |
|---|---|---|---|
| dining hours + menu | Babson | Dine On Campus JSON | live, unofficial |
| dining hours | Olin | sign posted in the dining hall | hard-coded in `data/olin-dining.json` |
| dining menu | Olin | nothing public | ask Olin Dining |
| BOW shuttle | all three | Wellesley HTML table, Babson PDF | timetable in `data/bow-shuttle.json`, no tracking |
| other shuttles | Babson, Wellesley | vendor tracker apps | no public feed found |
| MBTA | n/a | MBTA V3 API | live, free key |
| MWRTA Route 1 | Babson | static GTFS | schedule confirmed, realtime not |
| gym hours | Babson (LGRAC) | RecFit portal text, dates from the academic calendar | hard-coded in `data/gym.json` |
| gym crowding | any | nothing public | needs our own data |
| library hours | Babson | LibCal JSON feed | live, saved calendar as fallback |
| library hours | Olin | 24/7 keycard | one static line |
| building positions | Olin, Babson | OpenStreetMap | hard-coded in `data/places.json` |

The Babson half is easy. The Olin half is hand-entered: hours come from a posted sign, and the menu has no source yet.

## Food

### Babson: live, unofficial

Babson Dining runs on Dine On Campus: https://dineoncampus.com/babson

The site loads JSON from `https://apiv4.dineoncampus.com`. No login. Babson's site id is `5755b9bc90975be6911bdde5`.

Requests the site makes (checked):

- `GET /locations/weekly_schedule?site_id=<id>&date=YYYY-MM-DD&locale=en`
  Every location (23) with a `week` array: `date`, `status`, and `hours` as `start_hour`, `start_minutes`, `end_hour`, `end_minutes`.
- `GET /locations/status_by_site?siteId=<id>&locale=en`
  Open/closed label per location (16).
- `GET /sites/todays_menu?siteId=<id>`
  Locations, then periods (Breakfast, Lunch, Dinner), then stations, then items (`name`, `calories`, `portion`).

Gotchas:

- The site sends an `X-Visitor-Id: <uuid>` header. Without it, `status_by_site` said all 16 locations were open at 1:15 AM. With it: 15 closed, 1 open, which matched the site. A fresh random UUID works too. Still safer to compute open/closed ourselves from `weekly_schedule`.
- Undocumented API. It can change without notice.
- The site is behind Cloudflare, and a plain non-browser fetch of the page failed with a client error. Whether a server can call `apiv4` directly is not confirmed. If it blocks us, the fix is to ask Babson Dining, not to work around it.
- Worth an email to Babson Dining before launch either way.

Sample, week of Nov 29, 2026: Trim Dining Hall is Sun 10:00a-9:00p, Mon-Fri 7:15a-9:00p, Sat 8:00a-9:00p.

### Olin: hours from a posted sign, no feed

Hours come from the sign posted in the dining hall (photo shared 2026-12-05). They live in `data/olin-dining.json`.

| days | breakfast | lunch / brunch | dinner |
|---|---|---|---|
| Mon-Thu | 7:30am-10:30am | lunch 11:30am-2:00pm | 5:00pm-8:00pm |
| Fri | 7:30am-10:30am | lunch 11:30am-2:00pm | 5:00pm-7:30pm |
| Sat | continental 7:30am-10:30am | brunch 10:30am-2:00pm | 5:00pm-7:30pm |
| Sun | continental 7:30am-10:30am | brunch 10:30am-2:00pm | 5:00pm-8:00pm |

Notes:

- The sign prints weekday lunch as "11:30pm - 2:00pm". Entered as 11:30am.
- These are regular term hours. Breaks, holidays and weather closures are not on the sign. Date-specific exceptions go in the `overrides` list in the data file.
- The app treats the gaps between meal periods as closed. That is an assumption from the sign.

Nothing online to pull. The only public dining site is Rebecca's Culinary Group: https://rebeccasculinarygroup.com/olin/ (olin.edu and MyOlin both link to it).

- Dining Hall page: no hours.
- Menu Items page: shows "Menu Specials Apr 29th-May 5th" and was last modified in May 2024. Stale.
- No feed, no API.

Still open:

- The weekly menu. Ask Olin Dining for it in any structured form. Contact on their site: dining.services@olin.edu
- How schedule changes get announced, so the overrides stay current.
- Menus can wait for v2.

## Transit

### BOW shuttle: timetable only

Built. No live tracking found, so the app shows scheduled times and says so on screen.

- The timetable is in `data/bow-shuttle.json`, transcribed on 2026-12-05 from Wellesley's page: https://www.wellesley.edu/about-us/offices-departments/transportation/shuttle-bus-schedule#bow
- Stops, in loop order: Wellesley Campus Center, Founders lot gates, Olin East Hall, Babson Hollister lot, Founders lot gates, Wellesley Campus Center. Every trip takes 27 minutes. East Hall is 12 minutes after the trip leaves Wellesley, and Hollister is 15.
- Mon-Fri: 23 trips, leaving Wellesley from 7:40am to 9:10pm, with four breaks. Sat: 16 trips, 3:10pm to 11:40pm. No Sunday service. Operator is JFK Transportation, 508-653-4500.

What is shaky:

- No dates. Wellesley's page has no effective date and nothing about breaks or holidays, and bow3colleges.org has nothing either. The app cannot tell when the shuttle is not running. The transit tab says so.
- Saturday. Wellesley's page gives only the span, 3:10pm to 11:40pm. The trip-by-trip times are from Babson's PDF for AY 2025-26, which is last year's but starts and ends at those times: https://www.babson.edu/media/babson/assets/isss/AY-2025-2026-BOW-Shuttle-Schedule.pdf
- Late weekday trips (leaving Wellesley at 9:40pm, 10:10pm and 10:40pm). Wellesley's page says Tuesday and Thursday only. Babson's 2025-26 PDF says Thursday and Friday only. The app follows Wellesley's page.
- Another Wellesley page lists Tue/Thu runs until 11:37 PM, which matches neither.

The Saturday and late-trip doubts are also written on those runs in the data file, as a `caveat`. The transit tab shows a run's caveat on the days that run applies. Delete each one once its times are confirmed.

One email to Wellesley's transportation office or to JFK would settle the Saturday times, the late-night days and the break dates.

### Babson and Wellesley shuttles: vendor apps

- Wellesley's MIT Exchange and Senate buses are tracked in the RideSystems app (agency "Wellesley College (Local Motion)"), per Wellesley's transportation pages (not confirmed current). Their timetables sit on the same Wellesley page as BOW.
- Babson has a "DPV Babson" tracker app from DPV Transportation (live bus location, ETAs). The listing names no routes. What it covers this year is not confirmed.
- No documented public API for either. For v1: show timetables or link out.

### Public transit: live

- MBTA V3 API: https://www.mbta.com/developers/v3-api
  Free, realtime predictions. 20 requests/min without a key, 1,000/min with a free one. Covers Woodland (Green Line D, about two miles from Babson) and commuter rail (Wellesley Hills is about a mile from Babson).
- MWRTA Route 1: Babson Knight Lot to Woodland T, weekdays. Static GTFS is listed here: https://www.transit.land/feeds/f-drt0-metrowestregionaltransitauthority
  Current feed version runs through 2027-04-30. Realtime not confirmed.
- MWRTA Catch Connect: on-demand, weekdays 6:45 am-6:45 pm, Wellesley service area. Link out.

## Gym

### Babson: Len Green Recreation and Athletics Complex (LGRAC, formerly BRAC)

Olin students have access with an Olin ID, per Olin's student involvement page and the student handbook.

Hours, from the RecFit portal's public dashboard (https://babson.dserec.com/online/dashboard):

- school year: Mon-Fri 6:00am-11:00pm, Sat-Sun 8:00am-10:00pm
- winter and summer break: Mon-Fri 6:00am-8:00pm, Sat-Sun 8:00am-1:00pm
- holidays and graduation weekend vary

Do not scrape the athletics site's Facility Hours page. On Dec 5 it still showed summer hours with May-July dates.

Built: both schedules are in `data/gym.json`, with the dates each applies and a list for one-off overrides.

- RecFit does not say when break starts and ends. The dates come from Babson's 2026-27 academic calendar (checked 2026-12-10): https://www.babson.edu/registrar/academic-calendar/academic-calendar-2026-2027/ . Break runs from the day residence halls close (Sat Dec 19, 2026) to the day before they open for returning students (Sun Jan 17, 2027). That RecFit switches on those days is not confirmed.
- Spring break (Mar 15 to 19, 2027) keeps school-year hours, because RecFit only names winter and summer break. Not confirmed.
- Nothing is entered after Fri May 7, 2027, the last exam day. Summer break starts when residence halls close on May 8, but its end depends on the 2027-28 calendar, which is not out yet. Until it is added, the tab says "no hours for today".
- Holidays and graduation weekend vary. The tab says so. Nothing is known about specific days, so there are no overrides yet.
- On 2026-12-10 the RecFit dashboard could not be read by a script (it loads its text with a request that refused one). The hours are still the ones read on Dec 5. Recheck them in a browser.
- The building point is Webster Center, the only building OpenStreetMap tags as a sports centre on Babson's campus. That the LGRAC is Webster Center is not confirmed.

### Olin: East Hall gym

Small gym on the lower level of East Hall. No published hours found, so it is not in the app. Its building point is in `data/places.json`, ready for when there are hours.

### How packed: nothing public

No occupancy number on the athletics pages or the public RecFit dashboard. BearTrak has crowd levels because, per the Cornell Sun, it draws on data Cornell makes available. Options here:

1. Ask Babson RecFit whether their check-in system (DSE Rec) can share a live count.
2. Crowd-source it: one-tap "empty / ok / packed" reports that expire.
3. For the East Hall gym only: build a door counter. Needs Olin's sign-off.

## Study

Built: Olin Library and Horn Library.

- **Olin Library**: keycard access 24/7, per https://library.olin.edu/ , so the app shows it as always open. It is in Milas Hall. Study rooms are first-come, no booking system. Nothing to pull.
- **Babson Horn Library**: live from LibCal's JSON feed (checked): `https://babson.libcal.com/widget/hours/grid?iid=4772&format=json&weeks=4&systemTime=0`. Horn is `lid` 10703. The feed answers with `Access-Control-Allow-Origin: *`, so it is meant to be read from other sites. The fallback is `data/horn-library.json`, the calendar as published on 2026-12-05, which runs through 2027-06-26.
- Finals hours come as a chain of days ("2am-2am", "2am-12am", "24 Hours", "12am-2am") that adds up to open around the clock, from Sun Dec 6 at 10am to Fri Dec 18 at 9pm. One link in the chain is ambiguous: a day that says only "12am-2am", followed by a day that opens at 2am. The app reads that day as open through to 2am the next morning. Read literally it would be two hours open and then a full day shut. It touches two dates, Dec 13 and May 2.
- **Wellesley**: also on LibCal (https://wellesley.libcal.com). Clapp needs a Wellesley OneCard after 5pm on weekdays and all weekend, so it is a weekday daytime option at best. Not in the app.
- Access: Babson's library says cross-registered students can use and borrow. General Olin access is not confirmed. The app shows Horn's hours, not whether an Olin ID gets you in.

## Location and distances

- Food and study name the building each place is in. With location on, they also say how far away it is: "0.3 mi", "450 ft", "right here".
- Nothing is asked for until someone taps "show how far away each place is". After that the phone remembers the answer.
- The position stays on the phone. It is only compared with the building points in `data/places.json`. No request the app makes includes it.
- Distances are straight lines to the middle of each building's outline. They are not walking routes, and the point is not the door. The app says this under the list.
- Building points are from OpenStreetMap, read 2026-12-05. The app credits OpenStreetMap next to the distances. Its license asks for that credit, so keep it.
- OpenStreetMap has no outline for Babson's HELV. The HELV is a renovation of the Babson Executive Conference Center, so it uses that building's point. Treat that one as rough.
- When the phone only shares an approximate location (worse than about 250 m), the app hides distances and says why.
- Babson's buildings are matched by the ids and names in the Dine On Campus feed. A building the feed adds later shows up under the feed's own name, with no distance, until it is added to `data/places.json`.
- Built with `expo-location`, foreground only. No background location and no "always" permission. In Expo Go the permission prompt is Expo Go's own. A store build uses the wording in `app.json`.
- Shuttle stops do not have distances yet.

## Suggested shape

- **App**: Expo (React Native). One codebase for iOS and Android. Current release is SDK 58 (Oct 15, 2026).
- **Data**: for now the app asks Dine On Campus and LibCal straight from the phone and falls back to bundled hours. The plan is still to move that out of the app: a small scheduled job pulls the live sources, merges the hand-kept files in `data/`, and publishes one `status.json`. The app only reads that file. When a source breaks, the job gets fixed without an app store release.
- **Hosting**: cheapest is a scheduled GitHub Action that publishes `status.json` to GitHub Pages. Not tested against Dine On Campus. Fallback is a small server. BearTrak's runs about $5/month.

## Shipping on both stores

- **Apple Developer Program**: $99/year. Apple waives it for accredited educational institutions that enroll as an organization and ship only free apps. Individuals do not qualify.
- **Google Play**: $25 one-time. A new personal account has to run a closed test with 12 testers opted in for 14 days straight before it can publish. Organization accounts skip that.
- So: ask early whether Olin can hold the accounts. If not, use personal accounts and start the 12-tester clock as soon as there is a build.

## What's left

In rough order:

1. Run it on a real phone. Only the food tab has been seen on a simulator so far. Check the location prompt and the distances, and that the phone can reach both feeds (Dine On Campus and LibCal).
2. Gym tab: built for LGRAC. Still open: East Hall hours, summer 2027 dates, holiday hours, and a recheck of RecFit's hours in a browser. There is no crowd data, so "how packed" stays out until there is a real source.
3. App icon and splash screen. Both are still Expo's placeholders.
4. Build setup. `eas.json` has development, development-simulator, preview and production profiles, and `expo-dev-client` is installed. `app.json` still has no iOS bundle identifier or Android package name. No build has been run.
5. Store accounts. See "Shipping on both stores". Nothing ships until that is decided. Draft privacy policy and listing copy are in `docs/`.
6. Emails that would firm up the data, drafted in `docs/emails.md` and not sent: Babson Dining (a heads-up about the feed), Wellesley transportation or JFK (BOW Saturday times, late-night days, break dates), Olin Dining (the menu, and how schedule changes are announced), Babson RecFit (a live count).
7. Later: the `status.json` job, menus, MBTA, distances to the shuttle stops, Wellesley.

## Open questions

1. Olin dining: hours are in. Where does the weekly menu come from, and how do schedule changes get announced?
2. How packed: which option for v1? Skipping it in v1 is also an option.
3. Who holds the store accounts, Olin or a person?
4. Is Wellesley in scope for food and study, or transit only?
5. BOW shuttle: which nights do the late trips run, what are this year's Saturday times, and when does it stop for breaks?
6. Can any Olin student get into Horn Library, or only cross-registered ones?

## Prior art

- **BearTrak** (Cornell): dining menus and hours, gym hours and crowd levels, library hours, TCAT tracking, printer locations, ID barcodes. iOS. https://www.cornellsun.com/article/2025/10/student-developed-app-beartrak-seeks-to-make-life-a-little-easier-for-cornellians-68e4b71e87a10
- **olin/olinapps**: older Olin app suite with a dining menu viewer + API and a printer list. Archived March 2019. https://github.com/olin/olinapps

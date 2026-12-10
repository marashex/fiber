# oneliner

This repo (fiber) holds the oneliner site and the shop tracker extension. Both were moved here on 2026-12-10. Some notes below still describe the old oneliner repo, like the hosting address. If the site is hosted from this repo, `experiments.baseUrl` in `app.json` becomes `/fiber`.

Olin's version of BearTrak, as a website. Everything on campus, one line each.

Status: food, transit, gym, study and shops work. It is a website now, not a phone app (changed 2026-12-10). Data check done 2026-12-05, gym dates added 2026-12-10. "Checked" below means the page or request was loaded that day. "Not confirmed" means not tested.

## What it does

- **food**: is the dining hall open, at Olin and at Babson (filter by campus). Babson shows saved usual hours, see "Food" below.
- **transit**: the BOW shuttle, plus connections at Babson and Wellesley
- **gym**: Babson's LGRAC hours. How packed it is waits for a real source.
- **study**: libraries
- **shops**: which Olin Shop trainings have open spots, from a copy the shop tracker extension publishes
- food, gym and study say where each place is, and how far it is from you once location is on
- runs in any browser, phone or computer

## Run it

Needs Node 22.13 or newer (24.3+ also works).

    npm install
    npm start

Then open http://localhost:8081/ . The dev server serves the site at the root. Only the built site lives under `/fiber/` (see "Hosting"). Opening `/fiber/` on the dev server shows "Unmatched Route".

Other commands: `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build`, which writes the finished site to `dist/`.

Run `npm install` again whenever `package.json` changes.

## Hosting

GitHub Pages, from this repo. `.github/workflows/pages.yml` runs the type-check, lint and tests on every push to `main`, builds the site, and publishes it. The address is https://marashex.github.io/fiber/ .

One-time setup, done by the repo owner: in the repo's Settings, under Pages, set Source to "GitHub Actions". Checked on 2026-12-10: Pages is on, but Source is still "Deploy from a branch", so every push to `main` also runs GitHub's own branch build, and the two deploys race. Until Source is switched, the address can end up showing the repo's files instead of the site.

- `app.json` sets `experiments.baseUrl` to `/fiber`, because a GitHub Pages project site lives under the repo's name. Change it if the site moves to its own domain.
- The site is a single page. GitHub Pages answers unknown paths with `404.html`, so the workflow copies `index.html` there, and a link like `/fiber/transit` still opens the right tab.
- Checked locally on 2026-12-10: the built site, served from a folder named `oneliner` with that `404.html`, opens every tab from its own address.

## What's built

- **food**: works. The Olin Dining Hall gets the big line and today's meals. Babson gets one line per place, grouped by building, with the buildings that have something open first. Filter by campus at the top.
- **transit**: works, from the timetable only. Pick Olin, Babson or Wellesley. It shows the next BOW shuttle, the stops it makes after that, and the rest of the day's departures. Nothing is tracked.
- **study**: works. Olin Library (always open) and Babson's Horn Library (live hours, with today and tomorrow). When LibCal can't be reached, it shows the saved calendar, says so, and offers "try again".
- **gym**: works, from posted hours only. Babson's LGRAC, with today's and tomorrow's hours and which schedule is on (term or break). See "Gym" below.
- **shops**: built, not yet live. Lists each tab of the Olin Shop training sheet with its upcoming times and open spots, with stars. The data comes from a copy the shop tracker extension publishes, which nobody has published yet. See "Shops" below.
- **distances**: food, gym and study name the building each place is in. Tap "show how far away each place is" and they also say how far it is from you. See "Location and distances" below.
- **layout** (after BearTrak's structure): groups of rows sit on rounded white cards over blue paper, in light and dark. Food has two chips, "open now" (hides what is closed) and "nearest" (puts the nearest building first, and asks for location if it is off). The campus and shuttle-stop pickers are one rounded track. The stops after the next shuttle are drawn as a line with a dot per stop. Each page shows the campus date under its title. Sections have a header with a count ("15 of 16 open"), shuttle times sit in small cells, warnings about the data go in a "heads up" card, and notes about sources go in one "about this data" block at the foot of the page. Icons are Material Symbols from a font bundled with the site, so they make no network requests.

Where things are:

- `data/olin-dining.json`: Olin's posted hours. Edit this when the sign changes.
- `data/babson-dining.json`: Babson's usual hours, the only Babson dining hours the site shows. Recapture them when Babson's schedule changes.
- `data/bow-shuttle.json`: the BOW timetable. Edit this when the schedule changes. Read its notes first.
- `data/horn-library.json`: Horn Library's published calendar through June 2027, shown only when the live feed fails to load.
- `data/gym.json`: LGRAC's two schedules and the dates each one applies. Read its notes first.
- `data/places.json`: where the buildings are, and what the site calls them.
- `src/lib/`: the open/closed logic, the shuttle logic, distances, the order of the Babson buildings, and the campus clock. Plain functions with tests.
- `src/sources/`: one file per data source. Dining, gym and library sources turn their data into the same `Place` shape.
- `src/features/`: the pieces of each page, plus `location/` for where the device is.
- `extensions/shop-tracker/`: the shop tracker Chrome extension, which reads the training sheet and publishes the copy the shops tab shows. It is not part of the site build and is left out of lint. See "Shops" below.
- `src/app/`: one file per tab. `src/components/app-tabs.tsx` is the tab bar.
- `src/constants/theme.ts`: colors and type. Blue paper, navy ink, white cards. Green text with a dot in front means "right now" (a place that is open, a shuttle about to leave) and nothing else.

Checked so far (2026-12-10): type-check, lint and 156 unit tests pass, Expo's doctor reports no issues, and the web build succeeds. Food, transit, gym and study were looked at in a desktop browser (headless Chrome), light and dark, from the built site. Horn Library loaded live there. The shops tab was checked the same way, light and dark, with a feed made by the extension's own code from a made-up training sheet, served in place of GitHub's: a fresh copy, a three-hour-old copy (shows the warning), and no copy (says so). Not confirmed: the extension publishing to GitHub (no token was set up), the saved-copy fallback, and the real sheet.

Not confirmed: the site in a phone's browser. That covers the location prompt, distances on a phone, the layout at phone width with a real keyboard and touch, and the "try again" paths.

The favicon is still Expo's placeholder.

## Data check, short version

| feature | campus | source | verdict |
|---|---|---|---|
| dining hours + menu | Babson | Dine On Campus JSON | a website can't read it, saved usual hours |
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

Most of the Babson half is easy. Its dining feed is the exception for a website (see below). The Olin half is hand-entered: hours come from a posted sign, and the menu has no source yet.

## Food

### Babson: saved usual hours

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
- The site is behind Cloudflare. On 2026-12-10 a request from a script to `apiv4` got a 403 from Cloudflare. If it blocks us, the fix is to ask Babson Dining, not to work around it.
- A website can't read it. `apiv4` sends no `Access-Control-Allow-Origin` header (checked 2026-12-10), so browsers refuse to hand its answer to another site. The phone app could read it because apps are not under that rule. So the website shows the usual hours saved in `data/babson-dining.json` (captured 2026-12-05) and says so. Breaks and holidays are not in them.
- The fix is an email to Babson Dining asking for a feed a website may read (drafted in `docs/emails.md`). Do not proxy around it.
- `src/sources/babson.ts` still has the parser for the `weekly_schedule` response, with its tests, for recapturing the saved hours and for the day there is a feed.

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
- The site treats the gaps between meal periods as closed. That is an assumption from the sign.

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

Built. No live tracking found, so the site shows scheduled times and says so on screen.

- The timetable is in `data/bow-shuttle.json`, transcribed on 2026-12-05 from Wellesley's page: https://www.wellesley.edu/about-us/offices-departments/transportation/shuttle-bus-schedule#bow
- Stops, in loop order: Wellesley Campus Center, Founders lot gates, Olin East Hall, Babson Hollister lot, Founders lot gates, Wellesley Campus Center. Every trip takes 27 minutes. East Hall is 12 minutes after the trip leaves Wellesley, and Hollister is 15.
- Mon-Fri: 23 trips, leaving Wellesley from 7:40am to 9:10pm, with four breaks. Sat: 16 trips, 3:10pm to 11:40pm. No Sunday service. Operator is JFK Transportation, 508-653-4500.

What is shaky:

- No dates. Wellesley's page has no effective date and nothing about breaks or holidays, and bow3colleges.org has nothing either. The site cannot tell when the shuttle is not running. The transit tab says so.
- Saturday. Wellesley's page gives only the span, 3:10pm to 11:40pm. The trip-by-trip times are from Babson's PDF for AY 2025-26, which is last year's but starts and ends at those times: https://www.babson.edu/media/babson/assets/isss/AY-2025-2026-BOW-Shuttle-Schedule.pdf
- Late weekday trips (leaving Wellesley at 9:40pm, 10:10pm and 10:40pm). Wellesley's page says Tuesday and Thursday only. Babson's 2025-26 PDF says Thursday and Friday only. The site follows Wellesley's page.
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

Small gym on the lower level of East Hall. No published hours found, so it is not on the site. Its building point is in `data/places.json`, ready for when there are hours.

### How packed: nothing public

No occupancy number on the athletics pages or the public RecFit dashboard. BearTrak has crowd levels because, per the Cornell Sun, it draws on data Cornell makes available. Options here:

1. Ask Babson RecFit whether their check-in system (DSE Rec) can share a live count.
2. Crowd-source it: one-tap "empty / ok / packed" reports that expire.
3. For the East Hall gym only: build a door counter. Needs Olin's sign-off.

## Study

Built: Olin Library and Horn Library.

- **Olin Library**: keycard access 24/7, per https://library.olin.edu/ , so the site shows it as always open. It is in Milas Hall. Study rooms are first-come, no booking system. Nothing to pull.
- **Babson Horn Library**: live from LibCal's JSON feed (checked): `https://babson.libcal.com/widget/hours/grid?iid=4772&format=json&weeks=4&systemTime=0`. Horn is `lid` 10703. The feed answers with `Access-Control-Allow-Origin: *`, so it is meant to be read from other sites. The fallback is `data/horn-library.json`, the calendar as published on 2026-12-05, which runs through 2027-06-26.
- Finals hours come as a chain of days ("2am-2am", "2am-12am", "24 Hours", "12am-2am") that adds up to open around the clock, from Sun Dec 6 at 10am to Fri Dec 18 at 9pm. One link in the chain is ambiguous: a day that says only "12am-2am", followed by a day that opens at 2am. The site reads that day as open through to 2am the next morning. Read literally it would be two hours open and then a full day shut. It touches two dates, Dec 13 and May 2.
- **Wellesley**: also on LibCal (https://wellesley.libcal.com). Clapp needs a Wellesley OneCard after 5pm on weekdays and all weekend, so it is a weekday daytime option at best. Not on the site.
- Access: Babson's library says cross-registered students can use and borrow. General Olin access is not confirmed. The site shows Horn's hours, not whether an Olin ID gets you in.

## Shops

Built from the shop tracker ("maroshex tabber"), a Chrome extension. It lives in `extensions/shop-tracker/`. On 2026-12-10 the extension was merged into the oneliner site, and then the whole project moved into this repo (fiber), with both histories.

- The training sheet is an Excel file on Olin's SharePoint. Its link answers 403 without an Olin login (checked 2026-12-10). A website can't use the visitor's SharePoint login, and the rule here is not to work around a block.
- So the extension publishes a copy. In someone's signed-in Chrome it reads the sheet every minute, as before. It also pushes a cleaned JSON copy to the `shop-feed` branch of this repo, as `shop-trainings.json`: on every change, and at least every 30 minutes otherwise. The branch holds only that file, so pushing to it never rebuilds the site (the deploy workflow only runs on `main`).
- The site reads it from https://raw.githubusercontent.com/marashex/fiber/shop-feed/shop-trainings.json . GitHub serves that to any site (checked 2026-12-10: `Access-Control-Allow-Origin: *`, cached for 5 minutes). It only works while the repo is public. The address is `FEED_URL` in `src/sources/shops.ts`.
- The cleaned copy is built by `toFeed` in `extensions/shop-tracker/lib.js`. It has dates, times, spots, training types, description rows and links. It has a trainer's name only when that column is headed like a trainer column ("trainer", "instructor", "staff", "lead"). Sign-up names are never in it, and description lines that look like sign-ups or waitlists are dropped. Tests check this.
- The site rechecks what is upcoming against the campus clock, looks for a newer copy every 5 minutes while the tab is open, and keeps the last good copy in the browser. When the copy is more than 75 minutes old, the tab warns that spots may have changed. There is no bundled fallback, unlike the other feeds, because a days-old list of sign-ups would mislead.
- Setup, once: in the extension's settings, under "Publish to the oneliner site", enter the repo (`marashex/fiber`), the branch (`shop-feed`) and a fine-grained GitHub token for that one repo with Contents: read and write. The first publish creates the branch. The token is kept in the extension's local storage.
- Publishing only happens while that Chrome is open with the extension running. When it is off, the site shows the last copy and its age.
- When there is no copy, or the copy is old, the tab has an "open the training sheet" button. It opens the sheet on SharePoint, where the visitor signs in with their own Olin login. This works in any browser.
- Embedding the sheet in the page instead was looked at on 2026-12-10 and doesn't work. The sharing link answers 403 without an Olin login, even with `action=embedview`. Inside a frame the visitor would have to sign in, and Microsoft's sign-in page refuses to load in a frame. Firefox and Safari also keep an existing SharePoint login out of frames on other sites. Making the link open to anyone would put the sign-up names on the public web, and that is the sheet owner's decision, not this site's.
- The extension's sheet reader (`lib.js`) is the only one. Its tests are in `extensions/shop-tracker/__tests__/`, and run with `npm test`. `src/lib/trainings.ts` checks the published copy.
- Fixed in the reader: a range like "1-3pm" read its 1 as a whole day, so the start came out as midnight.
- Times are worked out in the clock of the computer running the extension, and the site reads them as campus time. That is right as long as that computer is on Eastern time.
- Not on the site, extension only: alerts, the Outlook calendar conflict check, and picking columns by hand when the guess is wrong. Columns picked by hand do carry into the published copy.

## Location and distances

- Food, gym and study name the building each place is in. With location on, they also say how far away it is: "0.3 mi", "450 ft", "right here".
- Nothing is asked for until someone taps "show how far away each place is" (or the "nearest" chip). After that the browser remembers the answer.
- The position stays in the browser. It is only compared with the building points in `data/places.json`. No request the site makes includes it.
- Browsers only share location with sites served over HTTPS (or from the computer itself). GitHub Pages is HTTPS.
- Distances are straight lines to the middle of each building's outline. They are not walking routes, and the point is not the door. The site says this under the list.
- Building points are from OpenStreetMap, read 2026-12-05. The site credits OpenStreetMap next to the distances. Its license asks for that credit, so keep it.
- OpenStreetMap has no outline for Babson's HELV. The HELV is a renovation of the Babson Executive Conference Center, so it uses that building's point. Treat that one as rough.
- When the browser only shares an approximate location (worse than about 250 m), the site hides distances and says why.
- Babson's buildings are matched by the ids and names in the Dine On Campus feed. A building the feed adds later shows up under the feed's own name, with no distance, until it is added to `data/places.json`.
- Built with `expo-location`, which uses the browser's own location API. Only while the page is open. The prompt is the browser's.
- Shuttle stops do not have distances yet.

## How it's built

- **Site**: Expo (React Native for web) with Expo Router, SDK 58, exported as a single-page site. It used to also build iOS and Android apps. That setup was removed on 2026-12-10. It is in the git history if it is ever wanted back.
- **Data**: the site asks LibCal straight from the browser and falls back to bundled hours. Everything else is bundled. The old plan for a small scheduled job that publishes one `status.json` still applies, if a live feed ever needs a server in between. It is on the "later" list.

## What's left

In rough order:

1. Turn on GitHub Pages (see "Hosting") and push. Then open the site in a phone's browser: the location prompt, the distances, the layout, and "try again".
2. Gym tab: built for LGRAC. Still open: East Hall hours, summer 2027 dates, holiday hours, and a recheck of RecFit's hours in a browser. There is no crowd data, so "how packed" stays out until there is a real source.
3. Favicon. Still Expo's placeholder.
4. Shops tab: set up publishing in the extension (see "Shops"), check the first `shop-trainings.json` it pushes for anything that shouldn't be public, then look at the tab with the real sheet.
5. Privacy page. The draft in `docs/privacy-policy.md` is written for the website. It needs a public address, which could be a page on the site.
6. Emails that would firm up the data, drafted in `docs/emails.md` and not sent: Babson Dining (a feed a website may read), Wellesley transportation or JFK (BOW Saturday times, late-night days, break dates), Olin Dining (the menu, and how schedule changes are announced), Babson RecFit (a live count).
7. Later: the `status.json` job, menus, MBTA, distances to the shuttle stops, Wellesley.

## Open questions

1. Olin dining: hours are in. Where does the weekly menu come from, and how do schedule changes get announced?
2. How packed: which option for v1? Skipping it in v1 is also an option.
3. Is Wellesley in scope for food and study, or transit only?
4. BOW shuttle: which nights do the late trips run, what are this year's Saturday times, and when does it stop for breaks?
5. Can any Olin student get into Horn Library, or only cross-registered ones?

## Prior art

- **BearTrak** (Cornell): dining menus and hours, gym hours and crowd levels, library hours, TCAT tracking, printer locations, ID barcodes. iOS. https://www.cornellsun.com/article/2025/10/student-developed-app-beartrak-seeks-to-make-life-a-little-easier-for-cornellians-68e4b71e87a10
- **olin/olinapps**: older Olin app suite with a dining menu viewer + API and a printer list. Archived March 2019. https://github.com/olin/olinapps

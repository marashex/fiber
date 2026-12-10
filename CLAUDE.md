@AGENTS.md

# oneliner: working rules

Olin College's version of Cornell's BearTrak, as a website. Expo SDK 58 for web, expo-router,
TypeScript. One line per place: is it open, when's the next shuttle, how far is it.

Read README.md top to bottom before changing anything. It has every data source, what was
actually checked, the gotchas, the open questions and the "what's left" list.

## Honesty

- No overclaiming. A timetable is labeled scheduled. Saved hours shown after a failed fetch are
  labeled saved. "Checked" means it was actually run. Everything else is "not confirmed", in
  the README and when reporting.
- Never invent data. No made-up hours, menus, crowd levels or coordinates. No source, no line.
- Don't work around a block. Dine On Campus is unofficial and sits behind Cloudflare. If it
  stops answering, the fix is an email to Babson Dining.

## Data

- One file per source in `src/sources/`.
- Hand-kept data in `data/*.json`, with where it came from (`source`, `notes`).
- Live feeds get a cache and a bundled fallback.

## Logic

- Pure functions in `src/lib/` with Jest tests.
- Work expected test values out by hand. Don't paste what the code printed.
- All time math goes through `src/lib/time.ts`, in America/New_York.
- Leave these alone unless the facts change: the Horn Library "12am-2am" chain rule, the BOW
  Saturday and late-trip caveats, the rough HELV point. The README and data files explain each.

## Location

- Opt-in, only while the page is open, stays in the browser.
- Keep the OpenStreetMap credit wherever distances show.

## Design

- Blue paper, navy ink, white cards, one signal color. Green text with a dot means "right
  now" and nothing else. No yellow highlighter. Blue is the ground, never a signal.
- Overpass. Interface copy is lowercase, proper names keep their capitals, one line per place.
- See `src/constants/theme.ts`.
- Extend the patterns that are there. Don't refactor working code to taste.

## Formatting

- Single quotes, 100 columns, bracketSameLine, es5 trailing commas.
- README is plain sentences with no em dashes. Update it whenever what's built or what's
  checked changes.

## Packages

- `npx expo install` for Expo packages. Ask before adding anything else.

## Done means

Typecheck, lint, tests, expo-doctor and the web export pass:

    npm run typecheck
    npm run lint
    npm test
    npx expo-doctor
    npx expo export --platform web

## Ask first

- Before pushing, publishing the site, sending anything, creating an account, spending money
  or accepting terms. Pushing to main publishes the site (see `.github/workflows/pages.yml`).
- These decisions belong to the owner: whether Wellesley is in scope, what to do about "how
  packed", where the site is hosted, which icon.

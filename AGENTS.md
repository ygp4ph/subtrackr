# Subtrackr

Personal subscription tracker for iPhone, built with Expo / React Native and TypeScript.
iOS only (targeting iOS 26), single user, no account, no backend, no network dependency.
Everything is stored locally on the device. Prioritize mobile-first patterns, performance,
polish and simplicity.

## Expo has changed: do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved
or removed. Before writing any code that touches an Expo or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt, an index of all Expo docs with
   corrections to common LLM misconceptions. Follow its links to the specific page you need;
   never answer from memory.

## Commands

The project uses npm (`package-lock.json`). Use `npx`.

```bash
npx expo install <package>  # ALWAYS use instead of npm add: resolves SDK-compatible versions
npx expo start              # start the dev server (test on iPhone with Expo Go)
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
npx jest                    # unit tests
```

Run lint, typecheck, tests and expo-doctor before declaring any task done.
Do not run `npm audit fix --force`: it can break SDK-aligned versions.

## Build and distribution

- Do NOT use EAS (Build, Submit, Update). Do not suggest `eas build`, `eas.json` or an Expo account.
- The app is built by GitHub Actions (`.github/workflows/build.yml`): `expo prebuild`, then
  `xcodebuild` with code signing disabled, then packaged as an unsigned `.ipa` and attached
  to a GitHub release. The `.ipa` is installed on the iPhone with SideStore, which re-signs it
  with a free Apple ID.
- The CI must build with Xcode 26 / the iOS 26 SDK, otherwise the Liquid Glass tab bar and
  glass effects fall back to the old look. If the workflow is not on an Xcode 26 runner,
  tell the owner.
- The development machine runs Arch Linux: there is no Xcode and `npx expo run:ios` cannot be
  used. Day-to-day development happens in Expo Go over the local network.
- Expo Go only includes its bundled native modules. Avoid libraries with custom native code.
  If one is truly necessary, say so explicitly and explain that it can only be tested through
  a CI build and a SideStore install.
- Free Apple ID limits: no push notifications, iCloud, Sign in with Apple, associated domains,
  App Groups, widgets or app extensions. Use local notifications only. Before installing a
  dependency whose config plugin adds an entitlement, flag it.
- Bundle identifier: `me.ygp4ph.subtrackr`. Keep the app `name` in `app.json` free of spaces
  and special characters, because the CI uses it as the Xcode scheme name (`APP_NAME`).
- The repository is public: never commit secrets, `.env` files or tokens.

## Rules for native folders

- `ios/` and `android/` are generated (Continuous Native Generation) and are gitignored.
  Never create or edit them by hand and never commit them. Configure native behavior only in
  `app.json` and config plugins.
- Prefer recommended Expo modules over third-party libraries. Justify every new dependency.

## Product specification

### Home screen: month calendar

- The home screen is a calendar of the current month, with previous/next month navigation
  (swipe and buttons), a "today" button, and the month title.
- Every subscription due on a day is displayed on that day cell as a token ("jeton"): its
  uploaded icon in a small round chip. Tokens are laid out inside the cell like game pieces.
  When a day holds more than 3 tokens, show 2 or 3 overlapping tokens plus a "+N" chip.
- Above the calendar, a prominent total ("hero" figure) shows the sum of everything due in the
  displayed month. It is the first thing visible on the home screen:
  - Very large, bold, tabular-figure number with the currency symbol, using a rounded or
    display font weight. A small label above it names the month ("Décembre 2026").
  - It updates with an animated number transition when the user switches month.
  - Amounts in other currencies are converted to the main currency using the manual exchange
    rates from settings. If some rates are missing, show the total of the convertible
    subscriptions plus a discreet indicator ("+ USD non converti") instead of a wrong sum.
    Tapping the total opens a breakdown per currency in its original amounts.
  - Below the total, a secondary line shows two smaller figures: the amount already due so far
    this month (past days) and the amount still to come, with a thin progress bar between them
    when the displayed month is the current one.
  - The block sits on a glass surface (`expo-glass-effect`, with a plain fallback) and scrolls
    away with the calendar or stays compact when the calendar is expanded, so the grid keeps
    enough room to display tokens without cramping.
  - Pure computation (sum per month, conversion, past/upcoming split) lives in `lib/money.ts`
    and `features/calendar/logic`, with unit tests, including months where no subscription is
    due and subscriptions paused or past their last due date.
- Next payment card ("Prochain prélèvement"): directly under the total, a card shows the next
  upcoming due subscription, computed across all active subscriptions regardless of the
  displayed month (navigating the calendar must not change it).
  - Content: the subscription icon, its name, its amount in its own currency, its payment
    method, and a human relative date label (rules below). Tapping the card opens the
    subscription detail screen.
  - If several subscriptions fall on that same next day, show the first one (sorted by amount
    descending, then name) with a "+N autres" label. Tapping that label opens the day sheet
    for that date.
  - If there is no upcoming occurrence (no subscription, all paused, or all past their last due
    date), show a neutral empty state inviting the user to add a subscription.
  - The card uses a glass surface (`expo-glass-effect`, with a plain fallback).
- Tapping a day opens a bottom sheet (Expo Router `formSheet` presentation) listing every
  subscription due that day with its icon, name, category, payment method and amount in its
  own currency, plus the day total per currency. Tapping an entry opens its detail screen.
- Days with a due date are visually distinct, today is highlighted, and past due dates of the
  current month are subtly dimmed.
- The calendar is custom-built (no heavy calendar library) so tokens can be placed freely.
  It must stay smooth when switching months.

#### Relative date label (French)

Compute the difference in calendar days between today (device local date) and the due date,
using date-only values. Never divide a millisecond difference by 86 400 000: daylight saving
changes make some days 23 or 25 hours long. Rules, in order:

- 0 days: "Aujourd'hui"
- 1 day: "Demain"
- 2 days: "Après-demain"
- 3 to 6 days: "Dans N jours" followed by the weekday ("Dans 4 jours, vendredi")
- 7 days or more, same year: weekday and date ("Lundi 14 décembre")
- 7 days or more, different year: weekday, date and year ("Vendredi 8 janvier 2027")

Always show the exact date alongside the relative label (for example "Demain, mardi 2
décembre") so the information is never ambiguous. Capitalize the first letter. Format dates
with `Intl.DateTimeFormat('fr-FR')` (supported by Hermes), without adding a date library only
for this.

The label must stay correct without reopening the app: refresh it when the app returns to the
foreground and when the local date changes (midnight), for example through an `AppState`
listener and a timer set to the next midnight.

Put the label logic in `lib/dates.ts` as a pure function that takes `today` and `dueDate` as
parameters (no hidden `new Date()` inside) so it is fully testable. Unit tests must cover
today, tomorrow, the day after tomorrow, 3 and 7 days out, month and year boundaries, a leap
day, and the days around the daylight saving change in March and October.

### Add / edit subscription

A form screen (modal) with these fields:

- Name (required).
- Amount (required) and currency (default currency from settings, ISO 4217 picker, searchable,
  with frequently used currencies first).
- Category (required): Transport, Housing, Energy, Telecom and Internet, Insurance, Health,
  Streaming and media, Software and apps, Leisure and sport, Education, Food, Taxes and
  finance, Other. Users can add custom categories (name, color, SF Symbol).
- Frequency (required). Presets: weekly, every 2 weeks, twice a month (same day and +15 days),
  monthly, every 2 months, quarterly, every 4 months, semiannual, annual, and "custom"
  (every N days / weeks / months / years). The picker must be ergonomic: presets first, custom
  last, with a plain-language summary ("Every 2 months, starting 5 March 2027").
- First due date (required, date picker).
- Last due date (optional, can be cleared). Occurrences after it are not generated.
- Icon: picked from the photo library (`expo-image-picker`), cropped square, resized
  (about 256 px) with `expo-image-manipulator`, copied into the app document directory. The
  icon is used for the calendar token and everywhere the subscription appears. Without an icon,
  fall back to a colored circle with the initials or the category symbol.
- Payment method: bank transfer, direct debit, Apple Pay, credit card, PayPal, cash, other.
- Extras (optional): notes, URL of the service, reminder (none, same day, 1 day, 3 days,
  7 days before), free-trial flag.

Validation is inline and in French. Editing and deleting are available from the detail screen;
deletion needs confirmation. Provide "pause" (stop occurrences without losing history) and
"duplicate".

### Other screens

- Subscriptions list: search, filter by category/payment method/status, sort by next due date,
  name or amount. Shows next due date and monthly-equivalent cost.
- Stats: monthly and yearly cost (normalized to monthly equivalent), upcoming 30-day total,
  per currency. The main visual is a pie chart ("camembert") of spending by category:
  - Each slice uses the category color, with a legend listing category, amount and percentage.
  - Tapping a slice or a legend row highlights it and shows its amount in the center or in a
    callout. A donut variant with the total in the middle is acceptable.
  - A segmented control switches the scope: monthly equivalent, yearly, or the displayed month
    of the calendar. A second toggle switches the grouping between category and payment method.
  - Amounts are converted to the main currency using the manual exchange rates from settings.
    If a rate is missing, exclude that subscription from the chart and show a notice listing
    the missing currencies.
  - Group slices under 3% into an "Other" slice. Handle the empty state (no data) and the
    single-category case (full circle) without visual glitches.
  - Implement it with `react-native-svg` (bundled in Expo Go), with simple animated slice
    transitions. Do not add a heavy charting library. Slice angle computation lives in
    `lib/` as a pure, unit-tested function.
  - Light and dark mode, accessible labels on slices ("Housing, 450 euros, 32 percent"), and
    haptic feedback on selection.
- Settings: default currency, optional manual exchange rates so totals can be shown in one
  main currency (no network, rates are entered by the user), notification permission and
  default reminder, app lock with Face ID (`expo-local-authentication`), theme (system, light,
  dark), JSON export, JSON import, erase all data (with strong confirmation).

### Export and import

- Export everything to a single JSON file (subscriptions, categories, settings, exchange rates)
  through `expo-file-system` and `expo-sharing`. Icons are embedded as base64 so the export is
  self-contained. Include a `version` field and an export date.
- Import validates the file (schema and version), previews what will be imported, and lets the
  user choose between merging and replacing. Never corrupt existing data on a failed import.

### Design and iOS 26 Liquid Glass

- Target iOS 26. The bottom tab bar must use the native Liquid Glass tab bar: use the Expo
  Router native tabs API (fetch the docs for the installed SDK to get the exact import and
  props), not a custom JS tab bar. Tabs: Calendar (home), Subscriptions, Stats, Settings.
- Use `expo-glass-effect` for glass surfaces where it makes sense (floating add button,
  total block, next payment card). Always provide a graceful fallback (plain blur or solid
  background) when glass is unavailable.
- Prefer native navigation headers, native form sheets and SF Symbols (`expo-symbols`).
- Light and dark mode, safe areas, haptics on key actions (`expo-haptics`), dynamic type
  friendly, accessible labels on every interactive element.
- UI language is French. Code, comments and commit messages are in English.

## Navigation and routing

- Use Expo Router for all navigation. Routes live in `src/app/`: every file there is a screen,
  `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils)
  outside `src/app/`.
- Import `Link`, `router` and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Target architecture

```
src/
  app/                       # Expo Router routes only (thin screens, no business logic)
    _layout.tsx              # root layout, providers, DB init and migrations, app lock gate
    (tabs)/
      _layout.tsx            # native tabs (Liquid Glass)
      index.tsx              # month calendar (home)
      subscriptions.tsx      # list, search, filters
      stats.tsx
      settings.tsx
    day/[date].tsx           # day sheet (formSheet): subscriptions due that day
    subscription/
      new.tsx                # add form (modal)
      [id].tsx               # detail
      [id]/edit.tsx          # edit form (modal)
    settings/
      categories.tsx         # manage custom categories
      exchange-rates.tsx
  features/
    calendar/                # month grid, day cell, token layout, TotalHero, NextPaymentCard, navigation
    subscriptions/           # form, list item, icon picker, detail components and hooks
    stats/                   # aggregations, PieChart component, chart math
    notifications/           # scheduling of local reminders
    backup/                  # JSON export and import
    security/                # Face ID app lock
  db/
    schema.ts
    client.ts                # expo-sqlite connection + versioned migrations
    repositories/            # all queries live here, nothing in components
  components/ui/             # Button, Card, Input, Chip, EmptyState, Sheet helpers
  lib/
    recurrence.ts            # occurrence generation (pure, heavily tested)
    money.ts                 # minor units, formatting, conversion
    dates.ts                 # date-only helpers, relative date label
  constants/                 # theme, default categories, payment methods, frequencies
  types/
```

### Layers and rules

- Dependency direction: `app` -> `features` -> `db` / `lib`. Never import from `app/` elsewhere.
- Persistence: `expo-sqlite` with explicit versioned migrations. Never change a shipped schema
  without adding a migration: the on-device data is the user's only copy.
- Tables: `subscriptions`, `categories`, `settings` (key/value), `exchange_rates`. Occurrences
  are NOT stored: they are computed on the fly from the subscription by `lib/recurrence.ts`.
- Money: store amounts as integers in minor units, never as floats. Always keep the amount in
  the subscription's own currency; conversion is a display concern only.
- Dates: due dates (first, last) are date-only strings `YYYY-MM-DD` interpreted in local time,
  never converted through UTC (a due date must not shift with the time zone). Technical
  timestamps (`created_at`, export date) are ISO 8601 UTC.
- Recurrence: occurrences are computed from the first due date as anchor, not by chaining from
  the previous occurrence. If the anchor day does not exist in a month (for example the 31st),
  use the last day of that month, and go back to the anchor day when it exists. Respect the
  optional last due date and paused state. Cover this with thorough unit tests (month ends,
  leap years, custom intervals, last date, DST changes).
- Icons: files live in the app document directory (`icons/<id>.png`), the DB stores only the
  relative path. Delete the file when the subscription is deleted. Never store absolute paths,
  they change between installs.
- State: read from the DB through hooks in `features/*/hooks`. Use React state/context for UI
  state. Add Zustand only if cross-screen state becomes painful.
- Notifications: schedule and cancel local notifications from `features/notifications`
  whenever a subscription is created, edited, paused or deleted. iOS limits pending local
  notifications to 64: schedule only the nearest occurrences and rebuild the queue on app start.
- Business logic lives in `lib/` or `features/*/logic` as pure functions with unit tests
  (Jest via `jest-expo`).
- TypeScript strict mode, functional components, one component per file.

## Workflow for the agent

- Build in small vertical slices (schema -> repository -> hook -> screen) and keep the app
  runnable in Expo Go after each step. Suggested order: DB and migrations, recurrence engine
  with tests, add-subscription form, calendar with total and next payment card, day sheet,
  list, export/import, notifications, stats with pie chart, settings, app lock.
- Make small, focused commits. Do not push tags: releases are triggered manually by the owner.
- When a requirement conflicts with an Expo Go or free-Apple-ID limitation, stop and explain
  the options instead of silently working around it.

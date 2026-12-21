# My Rally Calendar

A competitor's own rally calendar. It opens straight onto their season, with the next rally pinned at the top, and links each rally to its Rally Logistics pack and its RallyGo info page.

## How it works
- **Same Supabase project and accounts** as Rally Logistics (publishable key in `src/lib/supabase.js`).
- **A competitor's rallies are their Logistics packs** (`logistics_packs`): their own, ones they added themselves (`custom_name`), and ones shared with them (`pack_members`). No new tables.
- **Adding a rally** inserts a pack: `rally_id` (or `calendar_event_id` for calendar-only events) when picked from the calendar, or `custom_*` fields for their own. Logistics backfills stages the first time the pack is opened.
- **Links:** `/pack/{rally_id}`, `/pack/cal/{calendar_event_id}`, `/pack/custom/{packId}`, `/pack/team/{packId}` on Logistics; `/event/{rallyId}` (code-gated) or `/calendar/event/{id}` on RallyGo.
- **Offline:** the service worker serves the app shell offline; the last-loaded rallies are kept in `localStorage`.

## One-off setup (Vercel + DNS)
1. Vercel → Add New Project → import `WelshBadger/RallyGo` → **Root Directory: `Calendar`**. Framework preset Vite. No environment variables needed.
2. Vercel → the new project → Settings → Domains → add `calendar.rallygo.co.uk`.
3. IONOS DNS → add a **CNAME** record `calendar` → the target Vercel shows (usually `cname.vercel-dns.com`). Do not touch MX/SPF on `@`.
4. Optional: Project → Analytics → Enable.

After that, every push to `main` that touches `Calendar/` deploys automatically.

Status (21 Dec 2026): the main address is **myrallycalendar.co.uk** (IONOS: A `@` → 216.198.79.1, CNAME `www` → `e5cbec45e24bcd66.vercel-dns-017.com`). **rallycalendar.app** and both `www` versions redirect to it. calendar.rallygo.co.uk is still on the project but has no IONOS CNAME yet. Steps 1 and 2 were done 6 Dec. The Vercel project is `rallygo-calendar` (team carls-projects). The CNAME target Vercel gave for step 3 is `e5cbec45e24bcd66.vercel-dns-017.com`. The `rally-logistics` project now has an Ignored Build Step (`git diff --quiet HEAD^ HEAD -- .`), so it only builds when `RallyLogistics/` changes.

## Share link and calendar subscription
- `/share` (signed in): a share link `/s/<token>` (read-only season page) plus Add to Apple Calendar (`webcal://…/api/ics?t=<token>`) and Add to Google Calendar.
- `api/ics.js` is a Vercel function that returns the season as an iCalendar feed.
- Both read through the `shared_calendar(token)` database function; table `calendar_shares` holds one token per user. "Reset links" deletes the token, which kills old links and subscriptions.
- Database setup: run `supabase/calendar_shares.sql` once in the Supabase SQL editor before deploying.

## Local dev
```
cd Calendar
npm install
npm run dev
```

## Championship PDF import (/import)
"Add a rally" → "Import a championship calendar". The competitor uploads a
championship calendar PDF; the `extract-championship-calendar` edge function
(Supabase, verify_jwt off, checks the session itself, uses ANTHROPIC_API_KEY)
returns the rounds without saving anything. The review screen lets them tick,
edit and add rounds. Rounds that match a RallyGo calendar event (same weekend
plus a shared name word) are added as linked packs; the rest as custom packs.
Round, entry open/close dates and organiser go into the pack's Schedule notes,
which Rally Logistics shows in Event Schedule.

## Phone app (App Store and Google Play)

The same web app is wrapped as a native app with [Capacitor](https://capacitorjs.com)
(app id `uk.co.rallygo.calendar`, name "My Rallies"). Native projects live in
`ios/` and `android/`; icons and splash are generated from `assets/` with
`npx capacitor-assets generate`.

- After changing the web code: `npm run build && npx cap sync` (Capacitor 9 needs Node 24+).
- Store builds are made in the cloud by `.github/workflows/calendar-app.yml`
  (Actions → "Calendar phone app" → Run workflow), so no Xcode or Android Studio
  is needed. Pull requests get a test build of both apps.
- Links out to Rally Logistics and RallyGo open in an in-app browser sheet;
  share links always use https://myrallycalendar.co.uk.
- Account deletion (`/account`, `/delete-account`) calls the Supabase edge
  function in `supabase/functions/delete-account`. Privacy policy: `/privacy`.

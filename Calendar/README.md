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

## Local dev
```
cd Calendar
npm install
npm run dev
```

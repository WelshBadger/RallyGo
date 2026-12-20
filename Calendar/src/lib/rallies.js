import { supabase } from './supabase'
import { LOGISTICS_URL, RALLYGO_URL } from './config'
import { todayISO } from './dates'
import { mergeChampionships } from './filters'

// A competitor's rallies are their Rally Logistics packs: ones they own
// (from the RallyGo calendar or added themselves) and ones shared with them.
// That keeps one list, so anything added here also shows in Logistics.

const PACK_FIELDS = 'id, user_id, rally_id, calendar_event_id, custom_name, custom_date, custom_end_date, custom_location, car_number, results_url, championships, surface, driver, entry_status, club_event_id'
const CACHE_KEY = 'myRallies:v2'

export async function loadCalendarEvents() {
  const { data, error } = await supabase
    .from('calendar_events')
    .select('id, name, date, end_date, location, series, surface, status, rally_id, external_url')
    .order('date', { ascending: true })
  if (error) throw error
  return data || []
}

function toRally(pack, events, { shared = false, role = null, clubEvents = {} } = {}) {
  // Added from a club or championship calendar: the club's current details win
  // over the copy made when it was added, so date changes reach the competitor.
  const ce = pack.club_event_id ? clubEvents[pack.club_event_id] : null
  if (ce) {
    pack = {
      ...pack,
      custom_name: ce.name,
      custom_date: ce.date,
      custom_end_date: ce.end_date,
      custom_location: ce.location,
      surface: pack.surface || ce.surface,
    }
  }
  const ev = (pack.rally_id && events.find(e => e.rally_id === pack.rally_id))
    || (pack.calendar_event_id && events.find(e => e.id === pack.calendar_event_id))
    || null
  const isCustom = !!pack.custom_name

  let packUrl
  if (shared) packUrl = `${LOGISTICS_URL}/pack/team/${pack.id}`
  else if (isCustom) packUrl = `${LOGISTICS_URL}/pack/custom/${pack.id}`
  else if (pack.rally_id) packUrl = `${LOGISTICS_URL}/pack/${pack.rally_id}`
  else if (pack.calendar_event_id) packUrl = `${LOGISTICS_URL}/pack/cal/${pack.calendar_event_id}`

  let infoUrl = null
  const rallyId = pack.rally_id || ev?.rally_id
  if (rallyId) infoUrl = `${RALLYGO_URL}/event/${rallyId}`
  else if (ev) infoUrl = `${RALLYGO_URL}/calendar/event/${ev.id}`
  else if (ce?.link_url) infoUrl = ce.link_url

  return {
    key: pack.id,
    packId: pack.id,
    name: pack.custom_name || ev?.name || 'Rally',
    date: pack.custom_date || ev?.date || null,
    end_date: pack.custom_end_date || ev?.end_date || null,
    location: pack.custom_location || ev?.location || null,
    // The competitor's own setting wins over the RallyGo calendar's
    surface: pack.surface || ev?.surface || null,
    championships: mergeChampionships(pack.championships, ev?.series),
    driver: pack.driver || null,
    entryStatus: pack.entry_status || null,
    cancelled: ce ? !!ce.cancelled : ev?.status === 'cancelled',
    club: ce?.clubs?.name || null,
    clubEventId: pack.club_event_id || null,
    carNumber: pack.car_number || null,
    resultsUrl: pack.results_url || null,
    isCustom,
    shared,
    role,
    rallyId: pack.rally_id || null,
    calendarEventId: pack.calendar_event_id || ev?.id || null,
    packUrl,
    infoUrl,
  }
}

// Current details of the club events behind club packs. Only readable while
// the competitor is still a member; otherwise the pack's own copy is used.
async function loadClubEventsFor(packs) {
  const ids = [...new Set(packs.map(p => p.club_event_id).filter(Boolean))]
  if (!ids.length) return {}
  const { data, error } = await supabase
    .from('club_events')
    .select('id, name, date, end_date, location, surface, link_url, cancelled, clubs(name)')
    .in('id', ids)
  if (error) return {}
  return Object.fromEntries((data || []).map(e => [e.id, e]))
}

export async function loadMyRallies(userId) {
  const [events, own, member] = await Promise.all([
    loadCalendarEvents(),
    supabase.from('logistics_packs').select(PACK_FIELDS).eq('user_id', userId),
    supabase.from('pack_members').select(`role, logistics_packs(${PACK_FIELDS})`).eq('user_id', userId),
  ])
  if (own.error) throw own.error

  const clubEvents = await loadClubEventsFor([
    ...(own.data || []),
    ...((member.data || []).map(m => m.logistics_packs).filter(Boolean)),
  ])
  const rallies = (own.data || []).map(p => toRally(p, events, { clubEvents }))
  const ownIds = new Set(rallies.map(r => r.packId))
  if (!member.error) {
    for (const m of member.data || []) {
      const p = m.logistics_packs
      if (!p || ownIds.has(p.id)) continue
      rallies.push(toRally(p, events, { shared: true, role: m.role, clubEvents }))
    }
  }
  rallies.sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))

  const result = { events, rallies }
  try { localStorage.setItem(`${CACHE_KEY}:${userId}`, JSON.stringify({ at: Date.now(), ...result })) } catch {}
  return result
}

export function cachedMyRallies(userId) {
  try {
    const raw = localStorage.getItem(`${CACHE_KEY}:${userId}`)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

export function splitSeason(rallies) {
  const today = todayISO()
  const upcoming = rallies.filter(r => !r.date || (r.end_date || r.date) >= today)
  const past = rallies.filter(r => r.date && (r.end_date || r.date) < today).reverse()
  const next = upcoming.find(r => r.date && !r.cancelled) || null
  return { upcoming, past, next }
}

// Add a RallyGo calendar event to my calendar. Creates the same pack that
// Logistics would create on first open; Logistics backfills stages later.
// Optional calendar details set when adding (e.g. from a championship import)
function details({ championships, surface, driver, entryStatus } = {}) {
  const out = {}
  if (championships?.length) out.championships = championships
  if (surface) out.surface = surface
  if (driver) out.driver = driver
  if (entryStatus) out.entry_status = entryStatus
  return out
}

export async function addFromCalendar(userId, event, { notes, ...extra } = {}) {
  const link = event.rally_id
    ? { rally_id: event.rally_id, calendar_event_id: null }
    : { rally_id: null, calendar_event_id: event.id }
  const { data, error } = await supabase.from('logistics_packs').insert({
    ...link,
    user_id: userId,
    team_members: [],
    fuel_schedule: [],
    ...(notes ? { schedule_notes: notes } : {}),
    ...details(extra),
  }).select('id').single()
  if (error) throw error
  return data
}

// notes (optional) lands in the pack's Schedule notes in Rally Logistics,
// which is where imported entry dates and round info are kept.
export async function addOwnRally(userId, { name, date, end_date, location, notes, ...extra }) {
  const { data, error } = await supabase.from('logistics_packs').insert({
    user_id: userId,
    custom_name: name.trim(),
    custom_date: date || null,
    custom_end_date: end_date || null,
    custom_location: location?.trim() || null,
    team_members: [],
    fuel_schedule: [],
    ...(notes ? { schedule_notes: notes } : {}),
    ...details(extra),
  }).select('id').single()
  if (error) throw error
  return data
}

// Save the calendar details a competitor can set on one of their rallies.
export async function updateRallyDetails(packId, { championships, surface, driver, entryStatus }) {
  const { error } = await supabase.from('logistics_packs').update({
    championships: championships || [],
    surface: surface || null,
    driver: driver?.trim() || null,
    entry_status: entryStatus || null,
  }).eq('id', packId)
  if (error) throw error
}

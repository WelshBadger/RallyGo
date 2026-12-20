import { supabase } from './supabase'
import { publicOrigin } from './native'
import { mergeChampionships } from './filters'

// Clubs and championships (table clubs, kind 'club' | 'championship').
// Admins add events; the club sends one link (/c/<token>) to its members.
// Anyone with the link can see the calendar and subscribe to it; signed-in
// members add events to their own rally calendar as Logistics packs that
// remember club_event_id, so the club's later date changes flow through.

export const EVENT_KINDS = [
  ['rally', 'Rally'],
  ['road_rally', 'Road rally / navigation'],
  ['autotest', 'Autotest'],
  ['trial', 'Trial'],
  ['sprint', 'Sprint / hill climb'],
  ['social', 'Social'],
  ['meeting', 'Meeting'],
  ['other', 'Other'],
]
export const kindLabel = (k) => EVENT_KINDS.find(([v]) => v === k)?.[1] || 'Event'
export const orgLabel = (club) => (club?.kind === 'championship' ? 'championship' : 'club')

const CLUB_FIELDS = 'id, name, kind, description, website, token, created_at'
const EVENT_FIELDS = 'id, club_id, name, kind, date, end_date, location, details, link_url, surface, cancelled'

export async function loadMyClubs(userId) {
  const { data, error } = await supabase
    .from('club_members')
    .select(`role, clubs(${CLUB_FIELDS})`)
    .eq('user_id', userId)
  if (error) throw error
  return (data || []).filter(m => m.clubs).map(m => ({ ...m.clubs, role: m.role }))
    .sort((a, b) => (a.role === 'admin' ? 0 : 1) - (b.role === 'admin' ? 0 : 1) || a.name.localeCompare(b.name))
}

export async function createClub({ name, kind, description, website }) {
  const { data, error } = await supabase.rpc('create_club', {
    p_name: name.trim(), p_description: description || null, p_website: website || null, p_kind: kind || 'club',
  })
  if (error) throw error
  return data
}

export async function loadClub(clubId, userId) {
  const [club, events, members] = await Promise.all([
    supabase.from('clubs').select(CLUB_FIELDS).eq('id', clubId).maybeSingle(),
    supabase.from('club_events').select(EVENT_FIELDS).eq('club_id', clubId).order('date', { ascending: true, nullsFirst: false }),
    supabase.from('club_members').select('user_id, role, joined_at').eq('club_id', clubId),
  ])
  if (club.error) throw club.error
  if (!club.data) return null
  if (events.error) throw events.error
  const list = members.data || []
  // Names come from profiles (readable by any signed-in user, as for Logistics team search)
  let names = {}
  if (list.length) {
    const { data: profs } = await supabase.from('profiles').select('id, full_name, email').in('id', list.map(m => m.user_id))
    names = Object.fromEntries((profs || []).map(p => [p.id, p]))
  }
  const me = list.find(m => m.user_id === userId)
  return {
    club: club.data,
    role: me?.role || null,
    events: events.data || [],
    members: list.map(m => ({ ...m, name: names[m.user_id]?.full_name || null, email: names[m.user_id]?.email || null }))
      .sort((a, b) => (a.role === 'admin' ? 0 : 1) - (b.role === 'admin' ? 0 : 1) || (a.name || a.email || '').localeCompare(b.name || b.email || '')),
  }
}

export async function updateClub(clubId, { name, description, website }) {
  const { error } = await supabase.from('clubs').update({
    name: name.trim(), description: description?.trim() || null, website: website?.trim() || null,
  }).eq('id', clubId)
  if (error) throw error
}

export async function deleteClub(clubId) {
  const { error } = await supabase.from('clubs').delete().eq('id', clubId)
  if (error) throw error
}

export async function resetClubLink(clubId) {
  const { data, error } = await supabase.rpc('reset_club_link', { p_club: clubId })
  if (error) throw error
  return data
}

function eventRow(form) {
  return {
    name: form.name.trim(),
    kind: form.kind || 'rally',
    date: form.date || null,
    end_date: form.end_date || null,
    location: form.location?.trim() || null,
    details: form.details?.trim() || null,
    link_url: form.link_url?.trim() || null,
    surface: form.surface || null,
    cancelled: !!form.cancelled,
  }
}

export async function saveClubEvent(clubId, form) {
  const row = eventRow(form)
  const q = form.id
    ? supabase.from('club_events').update(row).eq('id', form.id)
    : supabase.from('club_events').insert({ ...row, club_id: clubId })
  const { data, error } = await q.select(EVENT_FIELDS).single()
  if (error) throw error
  return data
}

export async function deleteClubEvent(id) {
  const { error } = await supabase.from('club_events').delete().eq('id', id)
  if (error) throw error
}

export async function setMemberRole(clubId, userId, role) {
  const { error } = await supabase.from('club_members').update({ role }).eq('club_id', clubId).eq('user_id', userId)
  if (error) throw error
}

export async function removeMember(clubId, userId) {
  const { error } = await supabase.from('club_members').delete().eq('club_id', clubId).eq('user_id', userId)
  if (error) throw error
}

// Public calendar for a club link. null when the link is wrong or was reset.
export async function loadClubCalendar(token) {
  const { data, error } = await supabase.rpc('club_calendar', { p_token: token })
  if (error) throw error
  return data
}

export async function joinClub(token) {
  const { data, error } = await supabase.rpc('join_club', { p_token: token })
  if (error) throw error
  return data
}

// Club event ids already on this competitor's own calendar
export async function addedClubEventIds(userId) {
  const { data, error } = await supabase.from('logistics_packs').select('club_event_id').eq('user_id', userId).not('club_event_id', 'is', null)
  if (error) throw error
  return new Set((data || []).map(p => p.club_event_id))
}

// Put club events on my rally calendar. Each becomes a Logistics pack with the
// event's details copied in (Logistics shows those) and club_event_id set, so
// this calendar always shows the club's current dates. A championship's name
// goes in as the championship so the season filters pick it up.
export async function addClubEvents(userId, club, events) {
  if (!events.length) return
  const rows = events.map(ev => ({
    user_id: userId,
    club_event_id: ev.id,
    custom_name: ev.name,
    custom_date: ev.date || null,
    custom_end_date: ev.end_date || null,
    custom_location: ev.location || null,
    surface: ev.surface || null,
    championships: club.kind === 'championship' ? mergeChampionships([club.name]) : [],
    team_members: [],
    fuel_schedule: [],
  }))
  const { error } = await supabase.from('logistics_packs').insert(rows)
  if (error) throw error
}

export function clubLinks(token) {
  const origin = publicOrigin()
  const host = new URL(origin).host
  const feed = `${host}/api/ics?c=${token}`
  const webcal = `webcal://${feed}`
  return {
    page: `${origin}/c/${token}`,
    feed: `https://${feed}`,
    apple: webcal,
    google: `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`,
  }
}

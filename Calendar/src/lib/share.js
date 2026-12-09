import { supabase } from './supabase'
import { publicOrigin } from './native'

// One secret token per competitor (table calendar_shares). The token is the
// whole key: the share page and the calendar feed both read through the
// shared_calendar() database function, which returns names, dates and places
// only. Resetting the token kills every old link and subscription.

export async function getOrCreateShare(userId) {
  const { data, error } = await supabase.from('calendar_shares').select('token').eq('user_id', userId).maybeSingle()
  if (error) throw error
  if (data) return data.token
  const ins = await supabase.from('calendar_shares').insert({ user_id: userId }).select('token').single()
  if (ins.error) throw ins.error
  return ins.data.token
}

export async function resetShare(userId) {
  const del = await supabase.from('calendar_shares').delete().eq('user_id', userId)
  if (del.error) throw del.error
  return getOrCreateShare(userId)
}

export async function loadShared(token) {
  const { data, error } = await supabase.rpc('shared_calendar', { p_token: token })
  if (error) throw error
  return data // null when the token is unknown or was reset
}

export function shareLinks(token) {
  const origin = publicOrigin()
  const host = new URL(origin).host
  const feed = `${host}/api/ics?t=${token}`
  const webcal = `webcal://${feed}`
  return {
    page: `${origin}/s/${token}`,
    feed: `https://${feed}`,
    apple: webcal,
    google: `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`,
  }
}

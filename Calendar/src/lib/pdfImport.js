import { supabase, SUPABASE_URL, SUPABASE_KEY } from './supabase'
import { todayISO } from './dates'

// Championship calendar import (PDF or image): send the file to the
// extract-championship-calendar edge function, then match each round it finds
// against the RallyGo calendar so matched rounds link to the full rally info.

export const MAX_PDF_MB = 20

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '')
    reader.onerror = () => reject(new Error('Could not read that file'))
    reader.readAsDataURL(file)
  })
}

const isPdf = (file) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
export const isAccepted = (file) => isPdf(file) || file.type.startsWith('image/') || /\.(heic|heif|jpe?g|png|webp)$/i.test(file.name)

// Photos (including iPhone HEIC) are redrawn to a JPEG no more than 2000px on
// the long edge. That keeps them small for poor signal and well under the AI's
// image limit, and the canvas decodes HEIC where the browser can show it.
function imageToJpegBase64(file, maxEdge = 2000) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.naturalWidth * scale)
      canvas.height = Math.round(img.naturalHeight * scale)
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.88).split(',')[1] || '')
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Couldn't open that image. Try a screenshot or a JPEG.")) }
    img.src = url
  })
}

export async function extractCalendarFile(file) {
  const pdf = isPdf(file)
  if (pdf && file.size > MAX_PDF_MB * 1024 * 1024) throw new Error(`That PDF is too big (${MAX_PDF_MB} MB max)`)
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('Please sign in again')
  const fileBase64 = pdf ? await fileToBase64(file) : await imageToJpegBase64(file)
  const mediaType = pdf ? 'application/pdf' : 'image/jpeg'

  let res
  try {
    res = await fetch(`${SUPABASE_URL}/functions/v1/extract-championship-calendar`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
        apikey: SUPABASE_KEY,
      },
      body: JSON.stringify({ fileBase64, mediaType, today: todayISO() }),
    })
  } catch {
    throw new Error('Could not reach the server. Check your signal.')
  }
  const body = await res.json().catch(() => ({}))
  if (!res.ok || body.error) throw new Error(body.error || `Import failed (${res.status})`)
  return body
}

// ── Matching rounds to RallyGo calendar events ──────────────────────────────

const STOP = new Set(['rally', 'rallies', 'stages', 'stage', 'the', 'of', 'and', 'round', 'rd', 'motor', 'club', 'mc', 'cc', 'mcc', 'championship', 'national', 'historic'])
const words = (s) => new Set((s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w.length > 1 && !STOP.has(w) && !/^\d{4}$/.test(w)))
const dayDiff = (a, b) => Math.abs((new Date(a + 'T00:00:00') - new Date(b + 'T00:00:00')) / 86400000)

// Same weekend (start within 2 days) and at least one name word in common.
// The date alone is not enough: most weekends have several UK rallies.
export function matchEvent(round, events) {
  if (!round.date) return null
  const rw = words(round.name)
  let best = null
  let bestScore = 0
  for (const ev of events) {
    if (!ev.date || dayDiff(ev.date, round.date) > 2) continue
    const ew = words(ev.name)
    let common = 0
    for (const w of rw) if (ew.has(w)) common++
    if (!common) continue
    const score = common / Math.max(rw.size, ew.size) - dayDiff(ev.date, round.date) * 0.01
    if (score > bestScore) { best = ev; bestScore = score }
  }
  return best
}

const fmt = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

// Text for the pack's Schedule notes in Rally Logistics.
export function roundNotes(round, { championship, season, sources }) {
  const lines = []
  const champ = [championship, season && !championship?.includes(season) ? season : null].filter(Boolean).join(' ')
  if (champ || round.round) {
    const r = round.round ? (/^\d+$/.test(round.round) ? `Round ${round.round}` : round.round) : null
    lines.push([champ, r].filter(Boolean).join(', '))
  }
  if (round.entries_open) lines.push(`Entries open ${fmt(round.entries_open)}`)
  if (round.entries_close) lines.push(`Entries close ${fmt(round.entries_close)}`)
  if (round.organiser) lines.push(`Organiser: ${round.organiser}`)
  if (round.notes) lines.push(round.notes)
  if (sources?.[0]?.url) lines.push(`Source: ${sources[0].url}`)
  return lines.length ? `From championship calendar\n${lines.join('\n')}` : null
}

// Search the web (via the search-championship-calendar edge function) for a
// championship's or a single rally's calendar for one year. Same result shape
// as extractCalendarFile, plus `sources` (pages the dates came from) and
// `message` (anything the competitor should know, e.g. provisional dates).
export async function searchCalendar(query, year) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('Please sign in again')
  let res
  try {
    res = await fetch(`${SUPABASE_URL}/functions/v1/search-championship-calendar`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
        apikey: SUPABASE_KEY,
      },
      body: JSON.stringify({ query, year: Number(year), today: todayISO() }),
    })
  } catch {
    throw new Error('Could not reach the server. Check your signal.')
  }
  const body = await res.json().catch(() => ({}))
  if (!res.ok || body.error) throw new Error(body.error || `Search failed (${res.status})`)
  return body
}

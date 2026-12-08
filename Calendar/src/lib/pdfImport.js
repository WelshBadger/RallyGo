import { supabase, SUPABASE_URL, SUPABASE_KEY } from './supabase'
import { todayISO } from './dates'

// Championship calendar PDF import: send the PDF to the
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

export async function extractCalendarPdf(file) {
  if (file.size > MAX_PDF_MB * 1024 * 1024) throw new Error(`That PDF is too big (${MAX_PDF_MB} MB max)`)
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('Please sign in again')
  const pdfBase64 = await fileToBase64(file)

  let res
  try {
    res = await fetch(`${SUPABASE_URL}/functions/v1/extract-championship-calendar`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
        apikey: SUPABASE_KEY,
      },
      body: JSON.stringify({ pdfBase64, today: todayISO() }),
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
export function roundNotes(round, { championship, season }) {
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
  return lines.length ? `From championship calendar\n${lines.join('\n')}` : null
}

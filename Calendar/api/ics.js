// Calendar feed for Apple / Google / Outlook subscriptions:
//   GET /api/ics?t=<share token>  ->  text/calendar
// Reads through the shared_calendar() database function with the public
// (publishable) key, so it can only see what the share page can see.

const SUPABASE_URL = 'https://nvheyugfzxgdwivdeist.supabase.co'
const SUPABASE_KEY = 'sb_publishable_DEaO368pVYaE2L3hCNcbog_abBhtALL'
const RALLYGO_URL = 'https://rallygo.co.uk'

// RFC 5545 text escaping and 75-octet line folding
const esc = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
function fold(line) {
  const out = []
  let rest = line
  while (Buffer.byteLength(rest) > 75) {
    let n = 75
    while (Buffer.byteLength(rest.slice(0, n)) > 75) n--
    out.push(rest.slice(0, n))
    rest = ' ' + rest.slice(n)
  }
  out.push(rest)
  return out.join('\r\n')
}
const ymd = (iso) => iso.replace(/-/g, '')
function dayAfter(iso) {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

export function buildIcs(data, stamp = new Date()) {
  const now = stamp.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const title = data.owner ? `${data.owner}'s rallies` : 'My rallies'
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//RallyGo//My Rally Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(title)}`,
    'X-WR-TIMEZONE:Europe/London',
    'REFRESH-INTERVAL;VALUE=DURATION:PT6H',
    'X-PUBLISHED-TTL:PT6H',
  ]
  for (const r of data.rallies || []) {
    if (!r.date) continue
    const end = r.end_date && r.end_date >= r.date ? r.end_date : r.date
    const url = r.rally_id ? `${RALLYGO_URL}/event/${r.rally_id}` : null
    lines.push(
      'BEGIN:VEVENT',
      `UID:${r.pack_id}@calendar.rallygo.co.uk`,
      `DTSTAMP:${now}`,
      `DTSTART;VALUE=DATE:${ymd(r.date)}`,
      `DTEND;VALUE=DATE:${ymd(dayAfter(end))}`,
      `SUMMARY:${esc((r.cancelled ? 'CANCELLED: ' : '') + r.name)}`,
      'TRANSP:TRANSPARENT',
    )
    if (r.location) lines.push(`LOCATION:${esc(r.location)}`)
    if (r.cancelled) lines.push('STATUS:CANCELLED')
    const notes = [
      r.entry_status === 'entered' ? 'Entered' : r.entry_status === 'interested' ? 'Interested' : null,
      r.driver ? `Driver: ${r.driver}` : null,
      r.car_number ? `Car ${r.car_number}` : null,
      url ? `Rally info: ${url}` : null,
    ].filter(Boolean)
    if (url) lines.push(`URL:${url}`)
    if (notes.length) lines.push(`DESCRIPTION:${esc(notes.join('\n'))}`)
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}

export default async function handler(req, res) {
  const token = String(req.query?.t || '').trim()
  if (!/^[a-f0-9]{16,64}$/i.test(token)) {
    res.status(404).send('Calendar not found')
    return
  }
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/shared_calendar`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_token: token }),
    })
    if (!r.ok) throw new Error(`supabase ${r.status}`)
    const data = await r.json()
    if (!data) {
      res.status(404).send('Calendar not found')
      return
    }
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8')
    res.setHeader('Content-Disposition', 'inline; filename="rallies.ics"')
    res.setHeader('Cache-Control', 'public, max-age=900, s-maxage=900')
    res.status(200).send(buildIcs(data))
  } catch (e) {
    res.status(502).send('Calendar temporarily unavailable')
  }
}

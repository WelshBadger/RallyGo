// Search the web for a championship's (or a single rally's) calendar for a
// given year, for the competitor calendar app.
//
// The competitor types e.g. "BTRDA Rally Championship" + 2027, or "Rally North
// Wales" + 2027. Claude searches the web and returns the rounds in the same
// shape as extract-championship-calendar, plus the pages it used, so the app
// can show them for review. Nothing is written to the database here.
//
// Deploy with verify_jwt = false (same reason as extract-championship-calendar:
// the gateway rejects this project's ES256 JWTs), so the session is checked
// here with auth.getUser. Only signed-in users can call it.
//
// Required secrets: ANTHROPIC_API_KEY (already set).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const MODEL = 'claude-opus-5-5'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    status,
  })
}

const ISO = /^\d{4}-\d{2}-\d{2}$/
const isoOrNull = (v: unknown) => (typeof v === 'string' && ISO.test(v) ? v : null)
const strOrNull = (v: unknown, max = 300) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null)
const SURFACES = new Set(['gravel', 'tarmac', 'mixed', 'road_rally', 'snow'])

function prompt(query: string, year: number, today: string) {
  return `A rally competitor (UK-based, stage rally / road rally) wants to add events to their personal calendar.

They searched for: "${query}"
Year: ${year}
Today's date: ${today}

Search the web for this. It is either a championship / series (find its full ${year} calendar of rounds) or a single rally (find that rally's ${year} running). Prefer official sources: the championship or organising club's website, Motorsport UK, then reputable rally news sites or the organiser's social media. Only use dates for the ${year} season. If the ${year} calendar has not been published yet, say so in "message" and return no events rather than guessing from a previous year.

When you have finished searching, reply with ONLY a JSON object, no other text, in this shape:

{
  "kind": "championship" or "rally",
  "championship": "championship name, or null for a single rally not tied to one",
  "season": "${year}",
  "message": "one short sentence for the competitor if something needs flagging (e.g. calendar provisional, not yet published, several championships matched and which one you chose), else null",
  "sources": [ { "title": "page title", "url": "https://..." } ],
  "events": [
    {
      "round": "round label, e.g. 1, R3, or null",
      "name": "event name",
      "date": "YYYY-MM-DD start date, or null if TBC",
      "end_date": "YYYY-MM-DD last day if multi-day, else null",
      "location": "venue, forest, town or county, or null",
      "surface": "gravel | tarmac | mixed | road_rally | snow, as stated or clearly implied by the championship or venue; null if unclear",
      "organiser": "organising club, or null",
      "entries_open": "YYYY-MM-DD, or null",
      "entries_close": "YYYY-MM-DD, or null",
      "notes": "one short useful line (provisional, reserve round, coefficient, website), or null"
    }
  ]
}

Rules:
- One entry per event, in date order. Do not invent events or dates: use null when a source doesn't say.
- "sources" lists the 1 to 4 pages the dates came from.
- If you could not find it, return "events": [] and explain in "message".`
}

async function callClaude(apiKey: string, messages: unknown[]) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-beta': 'server-side-fallback-2026-07-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: 'medium' },
      fallbacks: 'default',
      tools: [
        { type: 'web_search_20260318', name: 'web_search', max_uses: 6 },
        { type: 'web_fetch_20260318', name: 'web_fetch', max_uses: 4 },
      ],
      messages,
    }),
  })
  const body = await res.json()
  if (!res.ok) throw new Error(`AI request failed (${res.status}): ${body?.error?.message ?? 'unknown error'}`)
  return body
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405)

  try {
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
    if (!token) return json({ error: 'Please sign in first' }, 401)
    const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) return json({ error: 'Please sign in again' }, 401)

    const input = await req.json()
    const query = strOrNull(input.query, 120)
    const year = Number(input.year)
    if (!query || query.length < 3) return json({ error: 'Type a championship or rally name' }, 400)
    if (!Number.isInteger(year) || year < 2000 || year > 2100) return json({ error: 'Enter the year, e.g. 2027' }, 400)
    const todayStr = isoOrNull(input.today) ?? new Date().toISOString().slice(0, 10)

    const apiKey = Deno.env.get('ANTHROPIC_API_KEY')
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set on this function')

    // Server tools can pause a long turn; send it back to let it carry on.
    const messages: unknown[] = [{ role: 'user', content: prompt(query, year, todayStr) }]
    let body: any
    for (let i = 0; i < 4; i++) {
      body = await callClaude(apiKey, messages)
      if (body.stop_reason !== 'pause_turn') break
      messages.push({ role: 'assistant', content: body.content })
    }
    if (body.stop_reason === 'refusal') throw new Error("Couldn't search for that. Try different words.")

    const text = (body.content || []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('')
    const start = text.indexOf('{')
    const end = text.lastIndexOf('}')
    let parsed: any
    try {
      parsed = JSON.parse(text.slice(start, end + 1))
    } catch {
      throw new Error("Couldn't find a calendar for that. Try the full championship name.")
    }

    const events = (Array.isArray(parsed.events) ? parsed.events : [])
      .map((e: any) => {
        const date = isoOrNull(e?.date)
        let end_date = isoOrNull(e?.end_date)
        if (end_date && (!date || end_date <= date)) end_date = null
        const surface = typeof e?.surface === 'string' && SURFACES.has(e.surface.toLowerCase()) ? e.surface.toLowerCase() : null
        return {
          round: strOrNull(e?.round != null ? String(e.round) : null),
          name: strOrNull(e?.name),
          date,
          end_date,
          location: strOrNull(e?.location),
          surface,
          organiser: strOrNull(e?.organiser),
          entries_open: isoOrNull(e?.entries_open),
          entries_close: isoOrNull(e?.entries_close),
          notes: strOrNull(e?.notes),
        }
      })
      .filter((e: any) => e.name)

    const sources = (Array.isArray(parsed.sources) ? parsed.sources : [])
      .filter((s: any) => typeof s?.url === 'string' && /^https:\/\//.test(s.url))
      .slice(0, 4)
      .map((s: any) => ({ title: strOrNull(s.title, 120) || new URL(s.url).hostname, url: s.url }))

    return json({
      kind: parsed.kind === 'rally' ? 'rally' : 'championship',
      championship: strOrNull(parsed.championship),
      season: String(year),
      message: strOrNull(parsed.message),
      sources,
      events,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return json({ error: message }, 400)
  }
})

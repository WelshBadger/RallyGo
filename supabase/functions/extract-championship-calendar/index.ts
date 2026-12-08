// Championship calendar PDF or image → list of rounds, for the competitor calendar app.
//
// A competitor uploads a championship's calendar (PDF, or a photo/screenshot
// such as a Facebook calendar graphic); this returns the rounds
// it lists so the app can show them for review before anything is saved.
// Nothing is written to the database here.
//
// Deploy with verify_jwt = false: the functions gateway rejects this project's
// ES256 asymmetric JWTs (UNAUTHORIZED_ASYMMETRIC_JWT), so the caller's session
// is checked inside the function with auth.getUser instead. Only signed-in
// users can call it, which keeps the Anthropic key from being an open tap.
//
// Required secrets: ANTHROPIC_API_KEY (already set for extract-regulations).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const MODEL = 'claude-opus-5-5'
const MAX_PDF_BYTES = 20 * 1024 * 1024
const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    status,
  })
}

const ISO = /^\d{4}-\d{2}-\d{2}$/
const isoOrNull = (v: unknown) => (typeof v === 'string' && ISO.test(v) ? v : null)
const strOrNull = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 300) : null)
const SURFACES = new Set(['gravel', 'tarmac', 'mixed', 'road_rally', 'snow'])

function prompt(today: string) {
  return `This document or image is a motorsport (stage rally / road rally) championship calendar. It may be a photo or social media graphic: ignore logos, photos and adverts and read only the calendar itself. Extract every event (round) it lists.

Today's date is ${today}. If a date has no year, work it out from the season shown in the document; if none is shown, assume the next occurrence on or after today.

Return ONLY a JSON object, no other text, in this shape:

{
  "championship": "championship name as printed, or null",
  "season": "season/year as printed, e.g. 2027, or null",
  "events": [
    {
      "round": "round label as printed, e.g. 1, R3, Rd 3, or null",
      "name": "event name as printed",
      "date": "YYYY-MM-DD start date, or null if not given / TBC",
      "end_date": "YYYY-MM-DD last day if multi-day, else null",
      "location": "venue, forest, town or county as printed, or null",
      "surface": "gravel | tarmac | mixed | road_rally | snow: as stated, or inferred when the championship or venue makes it clear (a gravel or forest championship, or a forest venue, is gravel; a tarmac championship, airfield or circuit is tarmac); null if unclear",
      "organiser": "organising club, or null",
      "entries_open": "YYYY-MM-DD when entries open, or null",
      "entries_close": "YYYY-MM-DD closing date for entries, or null",
      "notes": "anything else useful for a competitor about this round in one short line (coefficient, reserve event, TBC, cancelled, website), or null"
    }
  ]
}

Rules:
- One entry per event, in date order. Do not invent events or dates.
- Include reserve/provisional rounds and mark them in notes.
- Use null for anything the document does not say.`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405)

  try {
    // Who is calling? Signed-in users only.
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
    if (!token) return json({ error: 'Please sign in first' }, 401)
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    )
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) return json({ error: 'Please sign in again' }, 401)

    // fileBase64 + mediaType; pdfBase64 is the older PDF-only field.
    const input = await req.json()
    const data: unknown = input.fileBase64 ?? input.pdfBase64
    const mediaType: string = input.fileBase64 ? String(input.mediaType || '') : 'application/pdf'
    const today = input.today
    if (!data || typeof data !== 'string') return json({ error: 'No file received' }, 400)
    const isImage = IMAGE_TYPES.has(mediaType)
    if (!isImage && mediaType !== 'application/pdf') return json({ error: 'Please upload a PDF or a photo (JPEG or PNG)' }, 400)
    if (data.length * 0.75 > (isImage ? MAX_IMAGE_BYTES : MAX_PDF_BYTES)) {
      return json({ error: isImage ? 'That image is too big (5 MB max)' : 'That PDF is too big (20 MB max)' }, 413)
    }
    const fileBlock = isImage
      ? { type: 'image', source: { type: 'base64', media_type: mediaType, data } }
      : { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data } }

    const apiKey = Deno.env.get('ANTHROPIC_API_KEY')
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set on this function')

    const todayStr = isoOrNull(today) ?? new Date().toISOString().slice(0, 10)

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 8000,
        messages: [{
          role: 'user',
          content: [
            fileBlock,
            { type: 'text', text: prompt(todayStr) },
          ],
        }],
      }),
    })
    const body = await res.json()
    if (!res.ok) throw new Error(`AI request failed (${res.status}): ${body?.error?.message ?? 'unknown error'}`)

    const text = (body.content || []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('')
    // Take the outermost JSON object, ignoring any code fences or chatter.
    const start = text.indexOf('{')
    const end = text.lastIndexOf('}')
    let parsed: any
    try {
      parsed = JSON.parse(text.slice(start, end + 1))
    } catch {
      throw new Error("Couldn't read the calendar from that file. Try a clearer copy.")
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

    return json({
      championship: strOrNull(parsed.championship),
      season: strOrNull(parsed.season != null ? String(parsed.season) : null),
      events,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return json({ error: message }, 400)
  }
})

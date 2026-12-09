// Delete the caller's own account and data. Required by the App Store and
// Google Play for apps that let people create an account.
//
// Deploy with verify_jwt = false (this project's ES256 JWTs are rejected by the
// functions gateway); the caller's session is checked here with auth.getUser,
// and a user can only ever delete themselves.
//
// Rows that reference auth.users with ON DELETE NO ACTION are removed first;
// everything else cascades (profiles, pack_members, calendar_shares, ...).
// Accounts that author news posts or organise rallies are refused, so an
// admin/organiser can't wipe site content by accident.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405)
  try {
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
    if (!token) return json({ error: 'Please sign in first' }, 401)
    const url = Deno.env.get('SUPABASE_URL') ?? ''
    const anon = createClient(url, Deno.env.get('SUPABASE_ANON_KEY') ?? '')
    const { data: { user }, error: authError } = await anon.auth.getUser(token)
    if (authError || !user) return json({ error: 'Please sign in again' }, 401)

    const body = await req.json().catch(() => ({}))
    if (body?.confirm !== 'DELETE') return json({ error: 'Confirmation missing' }, 400)

    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', {
      auth: { persistSession: false },
    })

    const [{ count: posts }, { count: rallies }] = await Promise.all([
      admin.from('news_posts').select('id', { count: 'exact', head: true }).eq('author_id', user.id),
      admin.from('rallies').select('id', { count: 'exact', head: true }).eq('organiser_id', user.id),
    ])
    if ((posts ?? 0) > 0 || (rallies ?? 0) > 0) {
      return json({ error: 'This account organises rallies or writes news on RallyGo, so it has to be deleted by hand. Please contact RallyGo.' }, 409)
    }

    for (const table of ['team_chat_messages', 'push_subscriptions', 'logistics_packs']) {
      const { error } = await admin.from(table).delete().eq('user_id', user.id)
      if (error) throw new Error(`Could not remove ${table}: ${error.message}`)
    }
    const { error } = await admin.auth.admin.deleteUser(user.id)
    if (error) throw new Error(error.message)

    return json({ deleted: true })
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Unknown error' }, 400)
  }
})

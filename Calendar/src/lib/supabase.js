import { createClient } from '@supabase/supabase-js'

// Same Supabase project and publishable key as Rally Logistics, so the same
// accounts and packs work here. The publishable key is safe in the client.
export const supabase = createClient(
  'https://nvheyugfzxgdwivdeist.supabase.co',
  'sb_publishable_DEaO368pVYaE2L3hCNcbog_abBhtALL'
)

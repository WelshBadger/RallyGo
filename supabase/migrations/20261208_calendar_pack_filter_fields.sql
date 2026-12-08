-- Competitor calendar filters (applied 8 Dec 2026 via the Supabase connector)
alter table public.logistics_packs
  add column if not exists championships text[] not null default '{}',
  add column if not exists surface text,
  add column if not exists driver text,
  add column if not exists entry_status text;
comment on column public.logistics_packs.championships is 'Competitor calendar: championships this rally counts towards (set on championship import, editable)';
comment on column public.logistics_packs.surface is 'Competitor calendar: gravel | tarmac | mixed | road_rally | snow; overrides calendar_events.surface';
comment on column public.logistics_packs.driver is 'Competitor calendar: who is driving on this event';
comment on column public.logistics_packs.entry_status is 'Competitor calendar: interested | entered';

-- Share link + calendar subscription for the competitor calendar.
-- One secret token per user. Anyone holding the token can read that user's
-- rally list (names, dates, places) through shared_calendar(), nothing else.

create table if not exists public.calendar_shares (
  user_id uuid primary key references auth.users(id) on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now()
);

alter table public.calendar_shares enable row level security;

drop policy if exists "Own calendar share" on public.calendar_shares;
create policy "Own calendar share" on public.calendar_shares
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Read-only season for a share token. SECURITY DEFINER so it works for
-- anonymous visitors and calendar apps; it returns only display fields.
create or replace function public.shared_calendar(p_token text)
returns json
language sql
stable
security definer
set search_path = public
as $$
  with s as (
    select user_id from calendar_shares where token = p_token
  ),
  ids as (
    select p.id from logistics_packs p, s where p.user_id = s.user_id
    union
    select m.pack_id from pack_members m, s where m.user_id = s.user_id
  ),
  packs as (
    select p.* from logistics_packs p join ids on ids.id = p.id
  ),
  rows as (
    select
      p.id as pack_id,
      coalesce(p.custom_name, e.name, 'Rally') as name,
      coalesce(p.custom_date, e.date) as date,
      coalesce(p.custom_end_date, e.end_date) as end_date,
      coalesce(p.custom_location, e.location) as location,
      coalesce(p.surface, e.surface) as surface,
      coalesce(p.championships, '{}') as championships,
      coalesce(e.series, '{}') as series,
      p.driver,
      p.entry_status,
      p.car_number,
      coalesce(e.status = 'cancelled', false) as cancelled,
      coalesce(p.rally_id, e.rally_id) as rally_id,
      coalesce(p.calendar_event_id, e.id) as calendar_event_id
    from packs p
    left join lateral (
      select * from calendar_events ce
      where (p.rally_id is not null and ce.rally_id = p.rally_id)
         or (p.rally_id is null and ce.id = p.calendar_event_id)
      limit 1
    ) e on true
  )
  select case when not exists (select 1 from s) then null else json_build_object(
    'owner', (select split_part(coalesce(pr.full_name, ''), ' ', 1) from profiles pr, s where pr.id = s.user_id),
    'rallies', coalesce((select json_agg(r order by r.date nulls last) from rows r), '[]'::json)
  ) end
$$;

revoke all on function public.shared_calendar(text) from public;
grant execute on function public.shared_calendar(text) to anon, authenticated;

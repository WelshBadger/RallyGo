-- Club and championship accounts for the rally calendar.
-- A club has admins and members. Admins add club events. The club sends one
-- link (/c/<token>) to its members: anyone with the link can see the club's
-- calendar and subscribe to it in Apple / Google / Outlook, and signed-in
-- members can add events to their own rally calendar (a logistics pack that
-- remembers club_event_id, so date changes from the club flow through).

create table if not exists public.clubs (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  -- 'club' or 'championship' (a championship publishes its rounds the same way)
  kind text not null default 'club' check (kind in ('club', 'championship')),
  description text,
  website text,
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.club_members (
  club_id uuid not null references public.clubs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  primary key (club_id, user_id)
);
create index if not exists club_members_user_idx on public.club_members(user_id);

create table if not exists public.club_events (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  kind text not null default 'rally',
  date date,
  end_date date,
  location text,
  details text,
  link_url text,
  surface text,
  cancelled boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists club_events_club_idx on public.club_events(club_id, date);

alter table public.logistics_packs
  add column if not exists club_event_id uuid references public.club_events(id) on delete set null;
create index if not exists logistics_packs_club_event_idx on public.logistics_packs(club_event_id);

-- My role in a club ('admin' | 'member' | null). SECURITY DEFINER so policies
-- on club_members can call it without recursing into themselves.
create or replace function public.club_role(p_club uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from club_members where club_id = p_club and user_id = auth.uid()
$$;
revoke all on function public.club_role(uuid) from public;
grant execute on function public.club_role(uuid) to authenticated;

alter table public.clubs enable row level security;
alter table public.club_members enable row level security;
alter table public.club_events enable row level security;

drop policy if exists "Club members read club" on public.clubs;
create policy "Club members read club" on public.clubs
  for select to authenticated using (club_role(id) is not null);
drop policy if exists "Club admins update club" on public.clubs;
create policy "Club admins update club" on public.clubs
  for update to authenticated using (club_role(id) = 'admin') with check (club_role(id) = 'admin');
drop policy if exists "Club admins delete club" on public.clubs;
create policy "Club admins delete club" on public.clubs
  for delete to authenticated using (club_role(id) = 'admin');

drop policy if exists "Club members read members" on public.club_members;
create policy "Club members read members" on public.club_members
  for select to authenticated using (club_role(club_id) is not null);
drop policy if exists "Club admins change roles" on public.club_members;
create policy "Club admins change roles" on public.club_members
  for update to authenticated using (club_role(club_id) = 'admin') with check (club_role(club_id) = 'admin');
drop policy if exists "Admins remove members, members leave" on public.club_members;
create policy "Admins remove members, members leave" on public.club_members
  for delete to authenticated using (club_role(club_id) = 'admin' or user_id = auth.uid());

drop policy if exists "Club members read events" on public.club_events;
create policy "Club members read events" on public.club_events
  for select to authenticated using (club_role(club_id) is not null);
drop policy if exists "Club admins add events" on public.club_events;
create policy "Club admins add events" on public.club_events
  for insert to authenticated with check (club_role(club_id) = 'admin');
drop policy if exists "Club admins edit events" on public.club_events;
create policy "Club admins edit events" on public.club_events
  for update to authenticated using (club_role(club_id) = 'admin') with check (club_role(club_id) = 'admin');
drop policy if exists "Club admins delete events" on public.club_events;
create policy "Club admins delete events" on public.club_events
  for delete to authenticated using (club_role(club_id) = 'admin');

-- Create a club and make the caller its first admin.
create or replace function public.create_club(p_name text, p_description text default null, p_website text default null, p_kind text default 'club')
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  insert into clubs (name, kind, description, website, created_by)
  values (trim(p_name), coalesce(p_kind, 'club'), nullif(trim(coalesce(p_description, '')), ''), nullif(trim(coalesce(p_website, '')), ''), auth.uid())
  returning id into v_id;
  insert into club_members (club_id, user_id, role) values (v_id, auth.uid(), 'admin');
  return v_id;
end
$$;
revoke all on function public.create_club(text, text, text, text) from public;
grant execute on function public.create_club(text, text, text, text) to authenticated;

-- Join a club from its link. Returns the club id (null if the link is wrong).
create or replace function public.join_club(p_token text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select id into v_id from clubs where token = p_token;
  if v_id is null then return null; end if;
  insert into club_members (club_id, user_id, role) values (v_id, auth.uid(), 'member')
  on conflict (club_id, user_id) do nothing;
  return v_id;
end
$$;
revoke all on function public.join_club(text) from public;
grant execute on function public.join_club(text) to authenticated;

-- New link for a club (old links and calendar subscriptions stop working).
create or replace function public.reset_club_link(p_club uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare v_token text;
begin
  if club_role(p_club) is distinct from 'admin' then raise exception 'Only club admins can do that'; end if;
  update clubs set token = replace(gen_random_uuid()::text, '-', '') where id = p_club returning token into v_token;
  return v_token;
end
$$;
revoke all on function public.reset_club_link(uuid) from public;
grant execute on function public.reset_club_link(uuid) to authenticated;

-- Public, read-only club calendar for a link token (share page + calendar feed).
create or replace function public.club_calendar(p_token text)
returns json
language sql
stable
security definer
set search_path = public
as $$
  select json_build_object(
    'club', json_build_object('id', c.id, 'name', c.name, 'kind', c.kind, 'description', c.description, 'website', c.website),
    'events', coalesce((
      select json_agg(json_build_object(
        'id', e.id, 'name', e.name, 'kind', e.kind, 'date', e.date, 'end_date', e.end_date,
        'location', e.location, 'details', e.details, 'link_url', e.link_url,
        'surface', e.surface, 'cancelled', e.cancelled
      ) order by e.date nulls last, e.name)
      from club_events e where e.club_id = c.id
    ), '[]'::json)
  )
  from clubs c where c.token = p_token
$$;
revoke all on function public.club_calendar(text) from public;
grant execute on function public.club_calendar(text) to anon, authenticated;

-- Keep updated_at fresh on club events
create or replace function public.touch_club_event()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end
$$;
drop trigger if exists club_events_touch on public.club_events;
create trigger club_events_touch before update on public.club_events
  for each row execute function public.touch_club_event();

-- The personal share link / calendar feed shows club events with the
-- club's current dates, name and place (same as the calendar app does).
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
      coalesce(ce.name, p.custom_name, e.name, 'Rally') as name,
      coalesce(case when ce.id is not null then ce.date end, p.custom_date, e.date) as date,
      coalesce(case when ce.id is not null then ce.end_date end, p.custom_end_date, e.end_date) as end_date,
      coalesce(ce.location, p.custom_location, e.location) as location,
      coalesce(p.surface, ce.surface, e.surface) as surface,
      coalesce(p.championships, '{}') as championships,
      coalesce(e.series, '{}') as series,
      p.driver,
      p.entry_status,
      p.car_number,
      coalesce(ce.cancelled, e.status = 'cancelled', false) as cancelled,
      coalesce(p.rally_id, e.rally_id) as rally_id,
      coalesce(p.calendar_event_id, e.id) as calendar_event_id,
      cl.name as club
    from packs p
    left join club_events ce on ce.id = p.club_event_id
    left join clubs cl on cl.id = ce.club_id
    left join lateral (
      select * from calendar_events ev
      where (p.rally_id is not null and ev.rally_id = p.rally_id)
         or (p.rally_id is null and ev.id = p.calendar_event_id)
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

-- Supabase grants anon execute directly, so revoke it there too
revoke execute on function public.club_role(uuid), public.create_club(text, text, text, text),
  public.join_club(text), public.reset_club_link(uuid) from anon;

-- Stamped: optional accounts and sync.
-- Guests never touch the database; these tables back "sign in to sync" and public profiles.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name text check (char_length(display_name) <= 40),
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.travel_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  constraint travel_data_size check (pg_column_size(data) < 512000)
);

alter table public.profiles enable row level security;
alter table public.travel_data enable row level security;

-- Each person reads and writes only their own rows.
create policy "own profile: select" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "own profile: insert" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "own profile: delete" on public.profiles for delete to authenticated using ((select auth.uid()) = id);
create policy "own profile: update" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "own data: select" on public.travel_data for select to authenticated using ((select auth.uid()) = user_id);
create policy "own data: insert" on public.travel_data for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own data: update" on public.travel_data for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own data: delete" on public.travel_data for delete to authenticated using ((select auth.uid()) = user_id);

-- Public profiles: one function returns only what a public page shows. Notes, ratings and
-- trips are stripped server side, so they never leave the database for other viewers.
create or replace function public.public_travel_record(p_username text)
returns table (username text, display_name text, data jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  select p.username,
         p.display_name,
         jsonb_build_object(
           'version', 1,
           'entries', coalesce((
             select jsonb_object_agg(e.key, jsonb_build_object('s', e.value->'s', 't', 0))
             from jsonb_each(t.data->'entries') as e
           ), '{}'::jsonb)
         )
  from public.profiles p
  join public.travel_data t on t.user_id = p.id
  where p.is_public and p.username = lower(p_username)
  limit 1;
$$;

revoke all on function public.public_travel_record(text) from public;
grant execute on function public.public_travel_record(text) to anon, authenticated;

-- Explicit table privileges for the Data API (row-level security still limits rows).
revoke all on public.profiles, public.travel_data from anon;
grant select, insert, update, delete on public.profiles, public.travel_data to authenticated;

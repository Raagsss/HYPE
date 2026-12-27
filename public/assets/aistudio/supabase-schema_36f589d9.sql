create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  city text not null default '',
  crew text not null default '',
  division text not null default '',
  avatar_url text not null default '',
  share_token uuid not null default gen_random_uuid(),
  role text not null default 'athlete' check (role in ('athlete', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists avatar_url text not null default '';
alter table public.profiles add column if not exists share_token uuid default gen_random_uuid();
update public.profiles set share_token = gen_random_uuid() where share_token is null;
alter table public.profiles alter column share_token set default gen_random_uuid();
alter table public.profiles alter column share_token set not null;
create unique index if not exists profiles_share_token_uidx on public.profiles (share_token);

create table if not exists public.races (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  race text not null,
  city text not null,
  division text not null,
  date date not null,
  time text not null,
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists races_user_date_idx on public.races (user_id, date desc);
create index if not exists races_status_date_idx on public.races (status, date desc);

create or replace function public.is_hype_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.create_hype_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, city, crew, division, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'city', ''),
    coalesce(new.raw_user_meta_data ->> 'crew', ''),
    coalesce(new.raw_user_meta_data ->> 'division', ''),
    coalesce(new.raw_user_meta_data ->> 'picture', new.raw_user_meta_data ->> 'avatar_url', '')
  )
  on conflict (id) do update set email = excluded.email, avatar_url = excluded.avatar_url;
  return new;
end;
$$;

drop trigger if exists on_hype_auth_user_created on auth.users;
create trigger on_hype_auth_user_created
  after insert on auth.users
  for each row execute procedure public.create_hype_profile();

insert into public.profiles (id, email, full_name, city, crew, division, avatar_url)
select
  users.id,
  users.email,
  coalesce(users.raw_user_meta_data ->> 'full_name', users.raw_user_meta_data ->> 'name', split_part(users.email, '@', 1)),
  coalesce(users.raw_user_meta_data ->> 'city', ''),
  coalesce(users.raw_user_meta_data ->> 'crew', ''),
  coalesce(users.raw_user_meta_data ->> 'division', ''),
  coalesce(users.raw_user_meta_data ->> 'picture', users.raw_user_meta_data ->> 'avatar_url', '')
from auth.users as users
where users.email is not null
on conflict (id) do update set email = excluded.email, avatar_url = excluded.avatar_url;

alter table public.profiles enable row level security;
alter table public.races enable row level security;

drop policy if exists "profiles_read_self_or_admin" on public.profiles;
create policy "profiles_read_self_or_admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_hype_admin()));

drop policy if exists "races_read_self_or_admin" on public.races;
create policy "races_read_self_or_admin" on public.races
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_hype_admin()));

drop policy if exists "athletes_submit_pending_races" on public.races;
create policy "athletes_submit_pending_races" on public.races
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and not (select public.is_hype_admin())
  );

drop policy if exists "admins_review_races" on public.races;
create policy "admins_review_races" on public.races
  for update to authenticated
  using ((select public.is_hype_admin()))
  with check ((select public.is_hype_admin()));

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
revoke all on public.races from anon, authenticated;
grant select, insert on public.races to authenticated;
grant update (status) on public.races to authenticated;

create or replace function public.get_hype_share_profile(p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'full_name', profile.full_name,
    'avatar_url', profile.avatar_url,
    'city', profile.city,
    'crew', profile.crew,
    'division', profile.division,
    'verified_races', coalesce((
      select jsonb_agg(jsonb_build_object(
        'race', race.race,
        'city', race.city,
        'division', race.division,
        'date', race.date,
        'time', race.time,
        'status', race.status
      ) order by race.date desc, race.created_at desc)
      from public.races as race
      where race.user_id = profile.id and race.status = 'verified'
    ), '[]'::jsonb)
  )
  from public.profiles as profile
  where profile.share_token = p_token;
$$;

revoke all on function public.get_hype_share_profile(uuid) from public;
grant execute on function public.get_hype_share_profile(uuid) to anon, authenticated;

-- After signing up with the account that should administer HYPE, run this once
-- in the Supabase SQL editor, replacing the email address:
-- update public.profiles set role = 'admin' where email = 'admin@example.com';

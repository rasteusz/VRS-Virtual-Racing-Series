-- VRS starter schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.races (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  circuit text,
  race_date timestamptz not null,
  attendance_deadline timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  created_at timestamptz not null default now(),
  author_discord_id text
);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  race_id uuid not null references public.races(id) on delete cascade,
  discord_user_id text not null,
  status text not null check (status in ('present','absent','unsure')),
  updated_at timestamptz not null default now(),
  unique (race_id, discord_user_id)
);

alter table public.races enable row level security;
alter table public.news enable row level security;
alter table public.attendance enable row level security;

-- Public can read public championship/news content.
create policy "Public can read races" on public.races for select using (true);
create policy "Public can read news" on public.news for select using (true);

-- Writes are intentionally performed only by Edge Functions using service role.
-- Do not create public insert/update policies for these tables.

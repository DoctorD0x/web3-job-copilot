-- Web3 Job Copilot: full database setup in ONE file.
-- Safe to run any number of times (it creates what is missing and repairs the rest).
-- Supabase: SQL Editor > New query > paste everything > Run

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text unique,
  full_name text,
  headline text,
  lang text not null default 'vi',
  cv jsonb not null default '{}'::jsonb,
  portfolio_public boolean not null default false,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_user_idx on public.chat_messages(user_id, created_at);

create table if not exists public.jobs (
  id text primary key,
  source text not null,
  company text not null,
  title text not null,
  location text,
  remote boolean,
  url text not null,
  description text,
  salary text,
  posted_at timestamptz,
  scraped_at timestamptz not null default now(),
  active boolean not null default true
);
alter table public.jobs add column if not exists category text not null default 'web3';
alter table public.jobs add column if not exists country text;
create index if not exists jobs_scraped_idx on public.jobs(scraped_at desc);
create index if not exists jobs_category_idx on public.jobs(category, country);

create table if not exists public.job_matches (
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id text not null references public.jobs(id) on delete cascade,
  score int not null,
  verdict text,
  reasons jsonb not null default '[]'::jsonb,
  gaps jsonb not null default '[]'::jsonb,
  status text not null default 'new' check (status in ('new','saved','applied','interview','offer','rejected','hidden')),
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id text references public.jobs(id) on delete set null,
  company text not null,
  title text not null,
  jd text,
  analysis jsonb not null default '{}'::jsonb,
  cv jsonb not null default '{}'::jsonb,
  cover_letter text,
  status text not null default 'draft',
  interview_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.inbox_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sender text,
  channel text,
  body text not null,
  analysis jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.interview_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  application_id uuid references public.applications(id) on delete cascade,
  company text not null,
  round text,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.practice_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  set_id uuid not null references public.interview_sets(id) on delete cascade,
  question text not null,
  answer text not null,
  feedback jsonb not null default '{}'::jsonb,
  score int,
  created_at timestamptz not null default now()
);

-- AI summaries of job descriptions, shared by all users (one per job and language)
create table if not exists public.job_summaries (
  job_id text not null references public.jobs(id) on delete cascade,
  lang text not null,
  summary text not null,
  created_at timestamptz not null default now(),
  primary key (job_id, lang)
);

-- Daily usage counters for AI features (free plan limits)
create table if not exists public.usage_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  created_at timestamptz not null default now()
);
create index if not exists usage_events_user_kind on public.usage_events (user_id, kind, created_at desc);

-- Row level security
alter table public.profiles enable row level security;
alter table public.job_summaries enable row level security;
alter table public.usage_events enable row level security;
alter table public.chat_messages enable row level security;
alter table public.jobs enable row level security;
alter table public.job_matches enable row level security;
alter table public.applications enable row level security;
alter table public.inbox_messages enable row level security;
alter table public.interview_sets enable row level security;
alter table public.practice_attempts enable row level security;

drop policy if exists "own profile" on public.profiles;
drop policy if exists "public portfolios" on public.profiles;
drop policy if exists "own chat" on public.chat_messages;
drop policy if exists "jobs readable" on public.jobs;
drop policy if exists "own matches" on public.job_matches;
drop policy if exists "own applications" on public.applications;
drop policy if exists "own inbox" on public.inbox_messages;
drop policy if exists "own interview sets" on public.interview_sets;
drop policy if exists "own attempts" on public.practice_attempts;
drop policy if exists "summaries readable" on public.job_summaries;
drop policy if exists "own usage" on public.usage_events;

create policy "own profile" on public.profiles for all to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "public portfolios" on public.profiles for select to anon, authenticated using (portfolio_public = true);
create policy "own chat" on public.chat_messages for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "jobs readable" on public.jobs for select to authenticated using (true);
create policy "own matches" on public.job_matches for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own applications" on public.applications for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own inbox" on public.inbox_messages for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own interview sets" on public.interview_sets for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own attempts" on public.practice_attempts for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "summaries readable" on public.job_summaries for select to authenticated using (true);
create policy "own usage" on public.usage_events for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Table permissions. New Supabase projects no longer grant these automatically,
-- which caused "permission denied for table profiles" and an empty job list.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to authenticated, service_role;
grant select on public.profiles to anon;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
notify pgrst, 'reload schema';

-- Profile row on sign-up. Never blocks sign-up if something goes wrong.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
exception when others then
  raise warning 'handle_new_user: %', sqlerrm;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Users who signed up before this script ran get their profile row now.
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

select 'OK: database ready' as result;

-- Web3 Job Copilot: initial schema
-- Run in Supabase: SQL Editor > New query > paste > Run

create extension if not exists "pgcrypto";

-- One profile per user: the structured CV the agent builds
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

-- Conversation with the profile agent
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_user_idx on public.chat_messages(user_id, created_at);

-- Shared job catalogue filled by the scanner
create table if not exists public.jobs (
  id text primary key,                 -- source:external_id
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
create index if not exists jobs_scraped_idx on public.jobs(scraped_at desc);

-- Per-user fit score for a job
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

-- Tailored CV and cover letter per job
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

-- Recruiter inbox
create table if not exists public.inbox_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sender text,
  channel text,
  body text not null,
  analysis jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Interview prep sets and practice attempts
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

-- Row level security: every user sees only their own rows
alter table public.profiles enable row level security;
alter table public.chat_messages enable row level security;
alter table public.jobs enable row level security;
alter table public.job_matches enable row level security;
alter table public.applications enable row level security;
alter table public.inbox_messages enable row level security;
alter table public.interview_sets enable row level security;
alter table public.practice_attempts enable row level security;

create policy "own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "public portfolios" on public.profiles for select using (portfolio_public = true);
create policy "own chat" on public.chat_messages for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "jobs readable" on public.jobs for select using (auth.role() = 'authenticated');
create policy "own matches" on public.job_matches for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own applications" on public.applications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own inbox" on public.inbox_messages for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own interview sets" on public.interview_sets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own attempts" on public.practice_attempts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Create a profile row on sign-up
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

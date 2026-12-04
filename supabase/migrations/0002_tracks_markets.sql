-- Web3 Job Copilot: traditional jobs and markets (safe to run more than once)
alter table public.jobs add column if not exists category text not null default 'web3';  -- web3 | traditional
alter table public.jobs add column if not exists country text;                            -- ISO code when known, e.g. CA
create index if not exists jobs_category_idx on public.jobs(category, country);

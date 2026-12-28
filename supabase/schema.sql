-- Famevest: form storage for the website
-- Run once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Safe to re-run. Visitors can only ADD rows. Nobody can read, change or delete
-- rows with the public (publishable / anon) key; you read them in the dashboard.

-- 1. Newsletter subscribers (one row per email)
create table if not exists public.subscribers (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  email       text not null unique
              check (email = lower(email) and char_length(email) between 6 and 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  source      text check (char_length(source) <= 80),
  page        text check (char_length(page) <= 300),
  utm         jsonb check (utm is null or pg_column_size(utm) < 2000),
  status      text not null default 'pending' check (status in ('pending','confirmed','unsubscribed'))
);

-- 2. Follow alerts for a creator or company (one row per email + profile)
create table if not exists public.follows (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  email       text not null
              check (email = lower(email) and char_length(email) between 6 and 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  entity      text not null check (entity ~ '^(creator|company):[a-z0-9-]{1,120}$'),
  entity_name text check (char_length(entity_name) <= 200),
  page        text check (char_length(page) <= 300),
  active      boolean not null default true,
  unique (email, entity)
);

-- 3. Every other form: edits, contact, Gaply, events, reports, preferences, polls
create table if not exists public.submissions (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  form        text not null check (form in ('edit','contact','gaply','event','tool_report','profile','poll')),
  email       text check (email is null or (email = lower(email) and char_length(email) between 6 and 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  name        text check (char_length(name) <= 200),
  topic       text check (char_length(topic) <= 120),
  payload     jsonb not null default '{}'::jsonb check (pg_column_size(payload) < 20000),
  page        text check (char_length(page) <= 300),
  utm         jsonb check (utm is null or pg_column_size(utm) < 2000),
  status      text not null default 'new' check (status in ('new','in_review','done','spam'))
);
create index if not exists submissions_form_created on public.submissions (form, created_at desc);

-- Row Level Security: on for all three tables
alter table public.subscribers enable row level security;
alter table public.follows     enable row level security;
alter table public.submissions enable row level security;

-- The public key may insert only. No select, update or delete policies exist,
-- so reading is limited to you (dashboard / secret key).
drop policy if exists "website can add" on public.subscribers;
drop policy if exists "website can add" on public.follows;
drop policy if exists "website can add" on public.submissions;
create policy "website can add" on public.subscribers for insert to anon with check (true);
create policy "website can add" on public.follows     for insert to anon with check (true);
create policy "website can add" on public.submissions for insert to anon with check (status = 'new');

-- Column-level rights: the website can fill these columns and nothing else
-- (so a visitor can't mark themselves 'confirmed' or backdate a row).
revoke all on public.subscribers, public.follows, public.submissions from anon, authenticated;
grant insert (email, source, page, utm)                         on public.subscribers to anon;
grant insert (email, entity, entity_name, page)                 on public.follows     to anon;
grant insert (form, email, name, topic, payload, page, utm)     on public.submissions to anon;

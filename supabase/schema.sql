-- Cantonese app: database setup for Supabase.
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- It is safe to run again: every statement checks whether its object exists.
--
-- BEFORE RUNNING: replace the two email addresses in the "allowed_members" insert
-- near the bottom with the real addresses you will sign in with.

-- ---------------------------------------------------------------------------
-- Members: who may use the app, and in which role.
-- ---------------------------------------------------------------------------
create table if not exists public.allowed_members (
  email text primary key,
  role text not null check (role in ('learner', 'native')),
  display_name text not null
);
alter table public.allowed_members enable row level security;
-- No policies: nobody can read or change this table through the API.

create table if not exists public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('learner', 'native')),
  display_name text not null,
  created_at timestamptz not null default now()
);
alter table public.members enable row level security;

create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members where user_id = auth.uid());
$$;

create or replace function public.is_native() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members where user_id = auth.uid() and role = 'native');
$$;

drop policy if exists "members read members" on public.members;
create policy "members read members" on public.members
  for select to authenticated using (public.is_member());

-- New sign-ins become members only if their email is on the allowed list.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.members (user_id, role, display_name)
  select new.id, a.role, a.display_name
  from public.allowed_members a
  where lower(a.email) = lower(new.email)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Native-speaker layer: her approvals, corrections and recordings.
-- item_id is a syllabus id (t01-005), a dialogue id (t01-d1), a tone-set id
-- (t01-tones) or one of the learner's own word ids (w-...).
-- ---------------------------------------------------------------------------
create table if not exists public.item_native (
  item_id text primary key,
  approved boolean not null default false,
  hanzi_override text,
  jyutping_override text,
  english_override text,
  note text,
  audio_natural text,
  audio_careful text,
  updated_by uuid references auth.users (id),
  updated_at timestamptz not null default now()
);
alter table public.item_native enable row level security;
-- Her pitch line for each recording ({ hz: [...], median }), measured on her phone when she records.
alter table public.item_native add column if not exists pitch_natural jsonb;
alter table public.item_native add column if not exists pitch_careful jsonb;

drop policy if exists "members read native layer" on public.item_native;
create policy "members read native layer" on public.item_native
  for select to authenticated using (public.is_member());
drop policy if exists "native writes native layer" on public.item_native;
create policy "native writes native layer" on public.item_native
  for insert to authenticated with check (public.is_native());
drop policy if exists "native updates native layer" on public.item_native;
create policy "native updates native layer" on public.item_native
  for update to authenticated using (public.is_native()) with check (public.is_native());

-- ---------------------------------------------------------------------------
-- The learner's own words (imported list and words added in the app).
-- ---------------------------------------------------------------------------
create table if not exists public.learner_items (
  id text primary key,
  owner uuid not null references auth.users (id) on delete cascade default auth.uid(),
  hanzi text,
  jyutping text,
  english text not null,
  note text,
  source text,
  retired boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.learner_items enable row level security;

drop policy if exists "members read learner items" on public.learner_items;
create policy "members read learner items" on public.learner_items
  for select to authenticated using (public.is_member());
drop policy if exists "owner inserts learner items" on public.learner_items;
create policy "owner inserts learner items" on public.learner_items
  for insert to authenticated with check (owner = auth.uid() and public.is_member());
drop policy if exists "owner updates learner items" on public.learner_items;
create policy "owner updates learner items" on public.learner_items
  for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
-- No delete policy: words are retired, never deleted, so progress keeps its ids.

-- ---------------------------------------------------------------------------
-- Learner's personal notes per item (sound-alikes).
-- ---------------------------------------------------------------------------
create table if not exists public.learner_notes (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  item_id text not null,
  soundalike text,
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);
alter table public.learner_notes enable row level security;
drop policy if exists "own notes" on public.learner_notes;
create policy "own notes" on public.learner_notes
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_member());

-- ---------------------------------------------------------------------------
-- Progress. One row per user, item and skill.
-- best_stage can never go down: the trigger below enforces it on the server,
-- so no app version, bug or old phone can lower it.
-- ---------------------------------------------------------------------------
create table if not exists public.progress (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  item_id text not null,
  skill text not null check (skill in ('listening', 'speaking', 'reading', 'typing', 'writing')),
  best_stage integer not null default 0,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id, skill)
);
alter table public.progress enable row level security;
drop policy if exists "own progress" on public.progress;
create policy "own progress" on public.progress
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_member());

create or replace function public.progress_never_drops() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.best_stage := greatest(coalesce(old.best_stage, 0), coalesce(new.best_stage, 0));
  -- Keep the newer scheduling state if an older device syncs late.
  if old.updated_at > new.updated_at then
    new.state := old.state;
    new.updated_at := old.updated_at;
  end if;
  return new;
end;
$$;
drop trigger if exists progress_never_drops on public.progress;
create trigger progress_never_drops
  before update on public.progress
  for each row execute procedure public.progress_never_drops();

-- Append-only history of every answer. Lets progress be rebuilt if ever needed.
create table if not exists public.review_log (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  item_id text not null,
  skill text not null,
  result text not null,
  tone_score real,
  detail jsonb,
  at timestamptz not null
);
alter table public.review_log enable row level security;
drop policy if exists "own log read" on public.review_log;
create policy "own log read" on public.review_log
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "own log insert" on public.review_log;
create policy "own log insert" on public.review_log
  for insert to authenticated with check (user_id = auth.uid() and public.is_member());
-- No update or delete policies: the log is append-only.

-- ---------------------------------------------------------------------------
-- Phrase of the day (added in app 0.3.0). One phrase a day for the learner to say to her.
-- He picks and logs it; she can see it so she can listen out for it.
-- ---------------------------------------------------------------------------
create table if not exists public.phrase_of_day (
  learner_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  day date not null,
  item_id text not null,
  said_at timestamptz,
  understood boolean,
  updated_at timestamptz not null default now(),
  primary key (learner_id, day)
);
alter table public.phrase_of_day enable row level security;
drop policy if exists "members read phrase of the day" on public.phrase_of_day;
create policy "members read phrase of the day" on public.phrase_of_day
  for select to authenticated using (public.is_member());
drop policy if exists "learner writes phrase of the day" on public.phrase_of_day;
create policy "learner writes phrase of the day" on public.phrase_of_day
  for insert to authenticated with check (learner_id = auth.uid() and public.is_member());
drop policy if exists "learner updates phrase of the day" on public.phrase_of_day;
create policy "learner updates phrase of the day" on public.phrase_of_day
  for update to authenticated using (learner_id = auth.uid()) with check (learner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Vocab section (added in app 0.4.0).
-- 1. Progress gains a sixth skill, 'vocab' (sentence building). Safe to run again.
-- 2. Word orders: other ways of ordering a sentence's words. The course drafts some, he builds
--    others; she judges each one. id = '<sentence key>|<words in order, space-separated>'.
-- ---------------------------------------------------------------------------
alter table public.progress drop constraint if exists progress_skill_check;
alter table public.progress add constraint progress_skill_check
  check (skill in ('listening', 'speaking', 'reading', 'typing', 'writing', 'vocab'));

create table if not exists public.word_orders (
  id text primary key,
  target_key text not null,
  item_id text not null,
  order_text text not null,
  source text not null check (source in ('syllabus', 'learner')),
  status text not null check (status in ('pending', 'approved', 'rejected')),
  decided_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.word_orders enable row level security;
-- 0.5.0: her fix when an order isn't natural (how she'd say it, and an optional note),
-- and orders she adds herself.
alter table public.word_orders add column if not exists fix_text text;
alter table public.word_orders add column if not exists note text;
alter table public.word_orders drop constraint if exists word_orders_source_check;
alter table public.word_orders add constraint word_orders_source_check
  check (source in ('syllabus', 'learner', 'native'));
drop policy if exists "members read word orders" on public.word_orders;
create policy "members read word orders" on public.word_orders
  for select to authenticated using (public.is_member());
-- He can only suggest (pending); she can suggest-and-decide or decide.
drop policy if exists "members add word orders" on public.word_orders;
create policy "members add word orders" on public.word_orders
  for insert to authenticated with check (public.is_native() or (public.is_member() and status = 'pending'));
drop policy if exists "native decides word orders" on public.word_orders;
create policy "native decides word orders" on public.word_orders
  for update to authenticated using (public.is_native()) with check (public.is_native());

-- ---------------------------------------------------------------------------
-- Her side (added in app 0.6.0).
-- 1. learnt_items: the day he first learnt each phrase, so she can see what's new today and use
--    it with him. He writes; both read.
-- 2. heard_checks: her verdict when she hears him use a phrase for real ('right', 'close' or
--    'wrong', plus an optional note). She writes; both read. His app turns each one into a
--    real-life speaking answer once. Append-only: a later check simply adds another row.
-- ---------------------------------------------------------------------------
create table if not exists public.learnt_items (
  learner_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  item_id text not null,
  day date not null,
  updated_at timestamptz not null default now(),
  primary key (learner_id, item_id)
);
alter table public.learnt_items enable row level security;
drop policy if exists "members read learnt items" on public.learnt_items;
create policy "members read learnt items" on public.learnt_items
  for select to authenticated using (public.is_member());
drop policy if exists "learner adds learnt items" on public.learnt_items;
create policy "learner adds learnt items" on public.learnt_items
  for insert to authenticated with check (learner_id = auth.uid() and public.is_member());
drop policy if exists "learner updates learnt items" on public.learnt_items;
create policy "learner updates learnt items" on public.learnt_items
  for update to authenticated using (learner_id = auth.uid()) with check (learner_id = auth.uid());

create table if not exists public.heard_checks (
  id text primary key,
  learner_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null,
  verdict text not null check (verdict in ('right', 'close', 'wrong')),
  note text,
  created_by uuid not null references auth.users (id) default auth.uid(),
  at timestamptz not null default now()
);
alter table public.heard_checks enable row level security;
drop policy if exists "members read heard checks" on public.heard_checks;
create policy "members read heard checks" on public.heard_checks
  for select to authenticated using (public.is_member());
drop policy if exists "native adds heard checks" on public.heard_checks;
create policy "native adds heard checks" on public.heard_checks
  for insert to authenticated with check (created_by = auth.uid() and public.is_native());
-- No update or delete policies.

-- ---------------------------------------------------------------------------
-- Audio storage: private bucket. Members can listen; only the native speaker uploads.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('recordings', 'recordings', false)
on conflict (id) do nothing;

drop policy if exists "members listen" on storage.objects;
create policy "members listen" on storage.objects
  for select to authenticated using (bucket_id = 'recordings' and public.is_member());
drop policy if exists "native uploads" on storage.objects;
create policy "native uploads" on storage.objects
  for insert to authenticated with check (bucket_id = 'recordings' and public.is_native());

-- ---------------------------------------------------------------------------
-- WHO CAN USE THE APP. Replace these two emails, then run.
-- ---------------------------------------------------------------------------
insert into public.allowed_members (email, role, display_name) values
  ('LEARNER_EMAIL_HERE', 'learner', 'Noah'),
  ('NATIVE_EMAIL_HERE', 'native', 'HER_NAME_HERE')
on conflict (email) do update set role = excluded.role, display_name = excluded.display_name;

-- Accounts created before this script ran are linked here.
insert into public.members (user_id, role, display_name)
select u.id, a.role, a.display_name
from auth.users u join public.allowed_members a on lower(a.email) = lower(u.email)
on conflict (user_id) do update set role = excluded.role, display_name = excluded.display_name;

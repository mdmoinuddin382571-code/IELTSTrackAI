-- IELTS Track AI: complete, re-runnable database setup.
-- Paste into Supabase Dashboard > SQL Editor > New query, then Run. Safe to run more than once, on an empty
-- project or on one where migrations 001-004 were already applied. It never drops tables or deletes rows.
-- It is the idempotent equivalent of supabase/migrations/001-004 (keep them in step).
begin;

-- 001: KV workspace store (created by Make; recreated here only if absent). Service role only.
create table if not exists public.kv_store_15330f1a (key text not null primary key, value jsonb not null);
alter table public.kv_store_15330f1a enable row level security;
revoke all on public.kv_store_15330f1a from anon, authenticated, public;
grant select, insert, update, delete on public.kv_store_15330f1a to service_role;

-- 002: accounts
create table if not exists public.ielts_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique check (username ~ '^[a-z0-9_]{3,24}$'),
  full_name text not null check (length(trim(full_name)) between 1 and 100),
  deletion_requested_at timestamptz
);
create or replace function public.ielts_create_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
  -- Email sign-ups reserve a username in privileged app metadata; Google sign-ups have none (null is allowed).
  -- A returning or pre-existing profile is never overwritten and never blocks the Auth insert.
  insert into public.ielts_profiles(id,username,full_name) values(new.id,
    lower(trim(new.raw_app_meta_data->>'ielts_username')),
    coalesce(nullif(left(trim(coalesce(new.raw_user_meta_data->>'name',new.raw_user_meta_data->>'full_name')),100),''),'Learner'))
  on conflict (id) do nothing;
  return new;
end $$;
revoke all on function public.ielts_create_profile() from public,anon,authenticated;
drop trigger if exists ielts_new_user on auth.users;
create trigger ielts_new_user after insert on auth.users for each row execute function public.ielts_create_profile();
-- Existing accounts keep working: give any user without a profile one. Nothing is overwritten.
insert into public.ielts_profiles(id,full_name)
select id,coalesce(nullif(left(trim(raw_user_meta_data->>'name'),100),''),'Learner') from auth.users on conflict(id) do nothing;

create table if not exists public.ielts_sessions (
  digest text primary key, user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid unique not null references auth.sessions(id) on delete cascade,
  created_at timestamptz not null default now(), expires_at timestamptz not null
);
create index if not exists ielts_sessions_user_id_idx on public.ielts_sessions(user_id);
create or replace function public.ielts_expire() returns trigger language plpgsql security definer set search_path='' as $$
begin
  delete from public.ielts_sessions where user_id=new.id;
  return new;
end $$;
revoke all on function public.ielts_expire() from public,anon,authenticated;
drop trigger if exists ielts_invalidate on auth.users;
create trigger ielts_invalidate after update on auth.users for each row when
(old.encrypted_password is distinct from new.encrypted_password or old.banned_until is distinct from new.banned_until or old.raw_app_meta_data->>'role' is distinct from new.raw_app_meta_data->>'role') execute function public.ielts_expire();

create table if not exists public.ielts_limits(bucket text primary key, hits int not null, until_at timestamptz not null);
create index if not exists ielts_limits_until_at_idx on public.ielts_limits(until_at);
create or replace function public.ielts_allow(k text, ceiling int, duration int) returns boolean language plpgsql set search_path='' as $$
declare n int;
begin
 delete from public.ielts_limits where until_at <= now();
 insert into public.ielts_limits as l values(k,1,now()+make_interval(secs=>duration))
 on conflict(bucket) do update set hits=l.hits+1 returning hits into n;
 return n<=ceiling;
end $$;
revoke all on function public.ielts_allow(text,int,int) from public,anon,authenticated;
grant execute on function public.ielts_allow(text,int,int) to service_role;
alter table public.ielts_profiles enable row level security;
alter table public.ielts_sessions enable row level security;
alter table public.ielts_limits enable row level security;
revoke all on public.ielts_profiles,public.ielts_sessions,public.ielts_limits from public,anon,authenticated;
grant select,insert,update,delete on public.ielts_profiles,public.ielts_sessions,public.ielts_limits to service_role;

-- 003: exam sessions
create table if not exists public.ielts_exams (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 revision integer not null default 0 check (revision>=0),
 finished boolean not null default false,
 state jsonb not null check (jsonb_typeof(state)='object' and state->>'template'='river-1')
);
create unique index if not exists ielts_one_active on public.ielts_exams(owner_id) where not finished;
create index if not exists ielts_exam_history on public.ielts_exams(owner_id,created_at desc);
alter table public.ielts_exams enable row level security;
revoke all on public.ielts_exams from public,anon,authenticated;
grant select,insert,update on public.ielts_exams to service_role;

-- 004: optional Speaking recordings (separate from exam state)
create table if not exists public.ielts_speaking_clips (
  exam_id uuid not null references public.ielts_exams(id) on delete cascade,
  part smallint not null check (part between 0 and 2),
  audio text not null check (octet_length(audio) between 1 and 5600000),
  consent_at timestamptz not null default now(),
  primary key (exam_id,part)
);
alter table public.ielts_speaking_clips enable row level security;
revoke all on public.ielts_speaking_clips from public, anon, authenticated;
grant select, insert, update, delete on public.ielts_speaking_clips to service_role;

commit;
-- Make the API see the new tables and function immediately.
notify pgrst, 'reload schema';

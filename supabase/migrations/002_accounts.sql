begin;
create table public.ielts_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique check (username ~ '^[a-z0-9_]{3,24}$'),
  full_name text not null check (length(trim(full_name)) between 1 and 100),
  deletion_requested_at timestamptz
);
-- Claim the username in the same transaction as the Auth insert. Only
-- privileged app_metadata can reserve a username at registration.
create function public.ielts_create_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.ielts_profiles(id,username,full_name) values(new.id,
    lower(trim(new.raw_app_meta_data->>'ielts_username')),
    coalesce(nullif(left(trim(new.raw_user_meta_data->>'name'),100),''),'Learner'));
  return new;
end $$;
revoke all on function public.ielts_create_profile() from public,anon,authenticated;
create trigger ielts_new_user after insert on auth.users for each row execute function public.ielts_create_profile();
insert into public.ielts_profiles(id,full_name)
select id,coalesce(nullif(left(trim(raw_user_meta_data->>'name'),100),''),'Learner') from auth.users on conflict(id) do nothing;

create table public.ielts_sessions (
  digest text primary key, user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid unique not null references auth.sessions(id) on delete cascade,
  created_at timestamptz not null default now(), expires_at timestamptz not null
);
create index on public.ielts_sessions(user_id);
create function public.ielts_expire() returns trigger language plpgsql security definer set search_path='' as $$
begin
  delete from public.ielts_sessions where user_id=new.id;
  return new;
end $$;
revoke all on function public.ielts_expire() from public,anon,authenticated;
create trigger ielts_invalidate after update on auth.users for each row when
(old.encrypted_password is distinct from new.encrypted_password or old.banned_until is distinct from new.banned_until or old.raw_app_meta_data->>'role' is distinct from new.raw_app_meta_data->>'role') execute function public.ielts_expire();

create table public.ielts_limits(bucket text primary key, hits int not null, until_at timestamptz not null);
create index on public.ielts_limits(until_at);
create function public.ielts_allow(k text, ceiling int, duration int) returns boolean language plpgsql set search_path='' as $$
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
commit;

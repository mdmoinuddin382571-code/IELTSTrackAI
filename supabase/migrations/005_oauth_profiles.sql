-- Google sign-in: profiles for users without a reserved username, and a trigger that cannot conflict.
-- Safe to run after 002 (replaces the function only; existing triggers and rows are untouched).
begin;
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
commit;

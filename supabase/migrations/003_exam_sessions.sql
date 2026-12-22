begin;
create table public.ielts_exams (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 revision integer not null default 0 check (revision>=0),
 finished boolean not null default false,
 state jsonb not null check (jsonb_typeof(state)='object' and state->>'template'='river-1')
);
create unique index ielts_one_active on public.ielts_exams(owner_id) where not finished;
create index ielts_exam_history on public.ielts_exams(owner_id,created_at desc);
alter table public.ielts_exams enable row level security;
revoke all on public.ielts_exams from public,anon,authenticated;
grant select,insert,update on public.ielts_exams to service_role;
commit;

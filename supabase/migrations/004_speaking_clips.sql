begin;
-- Optional, bounded recordings are separate from exam state and history listings.
create table public.ielts_speaking_clips (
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

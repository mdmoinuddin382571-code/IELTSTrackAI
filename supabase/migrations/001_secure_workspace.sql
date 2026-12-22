-- The generated KV adapter uses the edge service role only. No direct browser access.
begin;
alter table public.kv_store_15330f1a enable row level security;
revoke all on public.kv_store_15330f1a from anon, authenticated, public;
grant select, insert, update, delete on public.kv_store_15330f1a to service_role;
commit;

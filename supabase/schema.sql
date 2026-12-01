-- Run once in Supabase SQL Editor on a new project.
-- Sequence is concurrency-safe. Gaps are intentional; codes are never recycled.
create sequence public.requirement_code_seq;
create table public.requirements (
  id uuid primary key default gen_random_uuid(),
  req_code text not null unique default ('REQ-' || lpad(nextval('public.requirement_code_seq')::text, greatest(3, length(currval('public.requirement_code_seq')::text)), '0')),
  requester_name text not null check (length(btrim(requester_name)) between 1 and 100),
  team text not null check (team in ('Sales','Marketing','Ops','Product')),
  title text not null check (length(btrim(title)) between 1 and 200),
  impact text not null check (length(btrim(impact)) between 1 and 4000),
  priority text not null check (priority in ('High','Medium','Low')),
  status text not null default 'Pending' check (status in ('Pending','In Progress','Done')),
  created_at timestamptz not null default now()
);
create index requirements_created_at_idx on public.requirements (created_at desc, req_code desc);
create index requirements_status_idx on public.requirements (status);
alter table public.requirements enable row level security;
-- SELECT is public by design for this internal portal and Realtime.
-- Name confirmation is not authentication. No direct client writes are granted.
grant select on public.requirements to anon, authenticated;
revoke insert, update, delete, truncate, references, trigger on public.requirements from anon, authenticated;
revoke all on sequence public.requirement_code_seq from anon, authenticated;
grant all on public.requirements to service_role;
grant usage, select on sequence public.requirement_code_seq to service_role;
create policy "Portal read access" on public.requirements for select to anon, authenticated using (true);
alter table public.requirements replica identity full;
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'requirements') then
    alter publication supabase_realtime add table public.requirements;
  end if;
end $$;

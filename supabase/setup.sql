begin;
create table if not exists public.qehwa_state (
  id integer primary key check (id = 1),
  rev bigint not null default 0,
  data jsonb not null
);
alter table public.qehwa_state enable row level security;
revoke all on table public.qehwa_state from public, anon, authenticated;
grant select, update on table public.qehwa_state to service_role;
insert into public.qehwa_state (id, data) values (1, '{"users":{},"tables":{}}'::jsonb)
on conflict (id) do nothing;
commit;

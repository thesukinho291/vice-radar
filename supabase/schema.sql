create table if not exists public.radar_runtime (
 id text primary key check (id = 'public'),
 payload jsonb,
 updated_at timestamptz,
 next_collect_at timestamptz not null default now()
);
alter table public.radar_runtime enable row level security;
revoke all on public.radar_runtime from anon, authenticated;
grant select, insert, update on public.radar_runtime to service_role;
insert into public.radar_runtime(id) values('public') on conflict do nothing;

create or replace function public.radar_acquire_collection()
returns boolean language sql security invoker set search_path = '' as $$
 with claimed as (
 update public.radar_runtime set next_collect_at = now() + interval '30 minutes'
 where id = 'public' and next_collect_at <= now()
 returning id
 ) select exists(select 1 from claimed);
$$;
revoke all on function public.radar_acquire_collection() from public, anon, authenticated;
grant execute on function public.radar_acquire_collection() to service_role;


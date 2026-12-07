-- Run once in the Supabase SQL Editor. Safe to run again.
-- Time sessions are stored independently of the workspace JSON so concurrent
-- devices cannot overwrite one another's tracked time.
create table if not exists public.time_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id text not null,
  project_id text not null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  constraint time_entries_valid_interval check (ended_at is null or ended_at >= started_at)
);

create unique index if not exists one_active_timer_per_user
  on public.time_entries(user_id) where ended_at is null;
create index if not exists time_entries_user_started
  on public.time_entries(user_id, started_at desc);

alter table public.time_entries enable row level security;
grant select on public.time_entries to authenticated;
revoke insert, update, delete on public.time_entries from anon, authenticated;

drop policy if exists "Owner can read time entries" on public.time_entries;
create policy "Owner can read time entries" on public.time_entries
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.start_task_timer(p_task_id text, p_project_id text)
returns public.time_entries
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_now timestamptz := clock_timestamp();
  v_entry public.time_entries;
begin
  if v_user is null then raise exception 'Sign in to track time'; end if;
  if nullif(trim(p_task_id), '') is null or nullif(trim(p_project_id), '') is null then
    raise exception 'A task and project are required';
  end if;
  -- Serializes starts and stops across browsers for this account.
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  select * into v_entry from public.time_entries
    where user_id = v_user and ended_at is null for update;
  if found and v_entry.task_id = p_task_id and v_entry.project_id = p_project_id then
    return v_entry;
  end if;
  update public.time_entries set ended_at = greatest(v_now, started_at)
    where user_id = v_user and ended_at is null;
  insert into public.time_entries(user_id, task_id, project_id, started_at)
    values (v_user, p_task_id, p_project_id, v_now)
    returning * into v_entry;
  return v_entry;
end;
$$;

create or replace function public.stop_task_timer(p_entry_id uuid)
returns public.time_entries
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_entry public.time_entries;
begin
  if v_user is null then raise exception 'Sign in to track time'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  update public.time_entries set ended_at = greatest(clock_timestamp(), started_at)
    where id = p_entry_id and user_id = v_user and ended_at is null
    returning * into v_entry;
  return v_entry;
end;
$$;

revoke all on function public.start_task_timer(text, text) from public, anon;
revoke all on function public.stop_task_timer(uuid) from public, anon;
grant execute on function public.start_task_timer(text, text) to authenticated;
grant execute on function public.stop_task_timer(uuid) to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'time_entries'
    ) then
    alter publication supabase_realtime add table public.time_entries;
  end if;
end;
$$;

-- Run once in the Supabase SQL Editor before enabling cloud sync.
-- Retire access to the earlier table keyed by a freely typed profile name.
do $$ begin
  if to_regclass('public.workspaces') is not null then
    execute 'revoke all on table public.workspaces from public, anon, authenticated';
  end if;
end $$;

create table if not exists public.user_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  workspace jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.user_workspaces enable row level security;
revoke all on table public.user_workspaces from public, anon;
grant select, insert, update on table public.user_workspaces to authenticated;

drop policy if exists "read own workspace" on public.user_workspaces;
create policy "read own workspace" on public.user_workspaces for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "insert own workspace" on public.user_workspaces;
create policy "insert own workspace" on public.user_workspaces for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "update own workspace" on public.user_workspaces;
create policy "update own workspace" on public.user_workspaces for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

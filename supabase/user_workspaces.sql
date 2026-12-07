-- Run once in the Supabase SQL Editor for this project.
-- Each signed-in account can read and write only its own workspace.
create table if not exists public.user_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  workspace jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.user_workspaces enable row level security;
grant select, insert, update on public.user_workspaces to authenticated;

drop policy if exists "Owner can read workspace" on public.user_workspaces;
create policy "Owner can read workspace"
on public.user_workspaces for select to authenticated
using (auth.uid() = user_id);

drop policy if exists "Owner can create workspace" on public.user_workspaces;
create policy "Owner can create workspace"
on public.user_workspaces for insert to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Owner can update workspace" on public.user_workspaces;
create policy "Owner can update workspace"
on public.user_workspaces for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

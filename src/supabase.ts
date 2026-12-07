import { createClient } from "@supabase/supabase-js";
import type { Workspace } from "./model";
import type { TimeEntry } from "./time";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const supabase = url && key ? createClient(url, key) : null;
export const accountEmail = import.meta.env.VITE_ACCOUNT_EMAIL as string | undefined;

export async function signIn(email: string, password: string) {
  if (!supabase) throw new Error("Cloud sync is not configured.");
  const result = await supabase.auth.signInWithPassword({ email, password });
  if (result.error) throw result.error;
  return result.data.user;
}

export async function signOut() { if (supabase) await supabase.auth.signOut(); }

export async function loadCloudWorkspace(userId: string) {
  if (!supabase) return null;
  const { data, error } = await supabase.from("user_workspaces").select("workspace,updated_at")
    .eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data ? { workspace: data.workspace as Workspace, updatedAt: data.updated_at as string } : null;
}

export async function saveCloudWorkspace(userId: string, workspace: Workspace) {
  if (!supabase) return;
  const { error } = await supabase.from("user_workspaces").upsert({
    user_id: userId, workspace, updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

export function subscribeToWorkspace(userId: string, onChanged: () => void) {
  if (!supabase) return () => {};
  const channel = supabase.channel(`workspace:${userId}`).on(
    "postgres_changes",
    { event: "UPDATE", schema: "public", table: "user_workspaces", filter: `user_id=eq.${userId}` },
    () => onChanged(),
  ).subscribe();
  return () => { void supabase.removeChannel(channel); };
}

export async function loadTimeEntries(userId: string): Promise<TimeEntry[]> {
  if (!supabase) return [];
  const all: TimeEntry[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("time_entries")
      .select("id,task_id,project_id,started_at,ended_at")
      .eq("user_id", userId)
      .order("started_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, from + 999);
    if (error) throw error;
    all.push(...data as TimeEntry[]);
    if (!data || data.length < 1000) break;
  }
  return all;
}

export async function startTaskTimer(taskId: string, projectId: string) {
  if (!supabase) throw new Error("Cloud sync is not configured.");
  const { error } = await supabase.rpc("start_task_timer", { p_task_id: taskId, p_project_id: projectId });
  if (error) throw error;
}

export async function stopTaskTimer(entryId: string) {
  if (!supabase) throw new Error("Cloud sync is not configured.");
  const { error } = await supabase.rpc("stop_task_timer", { p_entry_id: entryId });
  if (error) throw error;
}

export function subscribeToTimeEntries(userId: string, onChanged: () => void) {
  if (!supabase) return () => {};
  const channel = supabase.channel(`time:${userId}`).on(
    "postgres_changes",
    { event: "*", schema: "public", table: "time_entries", filter: `user_id=eq.${userId}` },
    () => onChanged(),
  ).subscribe();
  return () => { void supabase.removeChannel(channel); };
}

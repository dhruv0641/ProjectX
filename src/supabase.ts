import { createClient } from "@supabase/supabase-js";
import type { Workspace } from "./model";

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

export function subscribeToWorkspace(userId: string, onWorkspace: (workspace: Workspace) => void) {
  if (!supabase) return () => {};
  const channel = supabase.channel(`workspace:${userId}`).on(
    "postgres_changes",
    { event: "UPDATE", schema: "public", table: "user_workspaces", filter: `user_id=eq.${userId}` },
    (payload) => onWorkspace((payload.new as { workspace: Workspace }).workspace),
  ).subscribe();
  return () => { void supabase.removeChannel(channel); };
}

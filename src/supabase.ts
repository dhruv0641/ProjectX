import { createClient } from "@supabase/supabase-js";
import type { Workspace } from "./model";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const supabase = url && key ? createClient(url, key) : null;

export async function loadCloudWorkspace(profileName: string) {
  if (!supabase) return null;
  const { data, error } = await supabase.from("workspaces").select("workspace,updated_at")
    .eq("profile_name", profileName).maybeSingle();
  if (error) throw error;
  return data ? { workspace: data.workspace as Workspace, updatedAt: data.updated_at as string } : null;
}

export async function saveCloudWorkspace(profileName: string, workspace: Workspace) {
  if (!supabase) return;
  const { error } = await supabase.from("workspaces").upsert({
    profile_name: profileName, workspace, updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

export function subscribeToWorkspace(profileName: string, onWorkspace: (workspace: Workspace) => void) {
  if (!supabase) return () => {};
  const channel = supabase.channel(`workspace:${profileName}`).on(
    "postgres_changes",
    { event: "UPDATE", schema: "public", table: "workspaces", filter: `profile_name=eq.${profileName}` },
    (payload) => onWorkspace((payload.new as { workspace: Workspace }).workspace),
  ).subscribe();
  return () => { void supabase.removeChannel(channel); };
}

import { createClient } from "@supabase/supabase-js";
import type { Workspace } from "./model";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const supabase = url && key ? createClient(url, key) : null;

export async function loadCloudWorkspace(profileName: string) {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("workspaces")
    .select("workspace")
    .eq("profile_name", profileName)
    .maybeSingle();
  if (error) throw error;
  return (data?.workspace as Workspace | undefined) ?? null;
}

export async function saveCloudWorkspace(profileName: string, workspace: Workspace) {
  if (!supabase) return;
  const { error } = await supabase.from("workspaces").upsert({
    profile_name: profileName,
    workspace,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

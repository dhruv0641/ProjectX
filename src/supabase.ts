import { createClient } from "@supabase/supabase-js";
import { validateWorkspace, type Workspace } from "./model";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const supabase = url && key ? createClient(url, key) : null;

export async function loadCloudWorkspace(
  userId: string,
): Promise<Workspace | null> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase
    .from("user_workspaces")
    .select("workspace")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data ? validateWorkspace(data.workspace) : null;
}

export async function saveCloudWorkspace(
  userId: string,
  workspace: Workspace,
): Promise<void> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase
    .from("user_workspaces")
    .upsert({
      user_id: userId,
      workspace,
      updated_at: new Date().toISOString(),
    });
  if (error) throw error;
}

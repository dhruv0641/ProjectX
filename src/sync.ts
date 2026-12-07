import type { Workspace } from "./model";

export function shouldSeedCloud(local: Workspace, remote: Workspace | null) {
  return remote === null && (
    local.tasks.length > 0 ||
    local.projects.length > 1 ||
    local.projects.some((project) => project.notes.trim().length > 0)
  );
}

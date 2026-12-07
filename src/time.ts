export type TimeEntry = {
  id: string;
  task_id: string;
  project_id: string;
  started_at: string;
  ended_at: string | null;
};

export function elapsedMs(entry: TimeEntry, now = Date.now()) {
  const start = Date.parse(entry.started_at);
  const end = entry.ended_at ? Date.parse(entry.ended_at) : now;
  return Number.isFinite(start) && Number.isFinite(end) ? Math.max(0, end - start) : 0;
}

export function totalMs(entries: TimeEntry[], now = Date.now()) {
  return entries.reduce((sum, entry) => sum + elapsedMs(entry, now), 0);
}

export function totalSinceMs(entries: TimeEntry[], since: number, now = Date.now()) {
  return entries.reduce((sum, entry) => {
    const start = Date.parse(entry.started_at);
    const end = entry.ended_at ? Date.parse(entry.ended_at) : now;
    return sum + (Number.isFinite(start) && Number.isFinite(end) ? Math.max(0, end - Math.max(start, since)) : 0);
  }, 0);
}

export function formatDuration(ms: number, live = false) {
  const seconds = Math.floor(Math.max(0, ms) / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (live) return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  if (hours) return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  if (minutes) return `${minutes}m`;
  return seconds ? `${seconds}s` : "0m";
}

export function activeEntry(entries: TimeEntry[]) {
  return entries.find((entry) => entry.ended_at === null) ?? null;
}

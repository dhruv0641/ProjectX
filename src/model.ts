export const STATUSES = ["Backlog", "To do", "In progress", "Done"] as const;
export const PRIORITIES = ["Low", "Medium", "High", "Urgent"] as const;
export type Status = (typeof STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type Project = {
  id: string;
  name: string;
  color: string;
  description: string;
  notes: string;
};
export type Task = {
  id: string;
  number: number;
  title: string;
  description: string;
  projectId: string;
  status: Status;
  priority: Priority;
  due: string;
  subtasks: { id: string; title: string; done: boolean }[];
  createdAt: string;
  updatedAt: string;
};
export type Workspace = {
  version: 1;
  nextNumber: number;
  projects: Project[];
  tasks: Task[];
};
export const COLORS = ["#34836c", "#6e65ad", "#c47a39", "#477eb0", "#b85d7d"];
export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function isToday(task: Task, today = localDate()) {
  return task.status !== "Done" && !!task.due && task.due <= today;
}
export function createWorkspace(): Workspace {
  return {
    version: 1,
    nextNumber: 1,
    projects: [
      {
        id: "personal",
        name: "Personal",
        color: COLORS[0],
        description: "A little space for your next big thing.",
        notes: "",
      },
    ],
    tasks: [],
  };
}
export function validateWorkspace(value: unknown): Workspace {
  if (!value || typeof value !== "object")
    throw new Error("This file is not a ProjectX backup.");
  const w = value as Workspace;
  if (
    w.version !== 1 ||
    !Array.isArray(w.projects) ||
    !Array.isArray(w.tasks) ||
    !Number.isSafeInteger(w.nextNumber) ||
    w.nextNumber < 1 ||
    !w.projects.length
  )
    throw new Error("Unsupported or incomplete backup.");
  const string = (v: unknown) => typeof v === "string";
  const projectIds = new Set<string>();
  const taskIds = new Set<string>();
  const numbers = new Set<number>();
  for (const p of w.projects) {
    if (
      !p ||
      !string(p.id) ||
      !p.id ||
      projectIds.has(p.id) ||
      !string(p.name) ||
      !p.name.trim() ||
      !string(p.description) ||
      !string(p.notes) ||
      !/^#[0-9a-f]{6}$/i.test(p.color)
    )
      throw new Error("The backup contains an invalid project.");
    projectIds.add(p.id);
  }
  for (const t of w.tasks) {
    if (
      !t ||
      !string(t.id) ||
      !t.id ||
      taskIds.has(t.id) ||
      !Number.isSafeInteger(t.number) ||
      t.number < 1 ||
      t.number >= w.nextNumber ||
      numbers.has(t.number) ||
      !string(t.title) ||
      !t.title.trim() ||
      !string(t.description) ||
      !projectIds.has(t.projectId) ||
      !STATUSES.includes(t.status) ||
      !PRIORITIES.includes(t.priority) ||
      !string(t.due) ||
      (t.due !== "" &&
        (!/^\d{4}-\d{2}-\d{2}$/.test(t.due) ||
          Number.isNaN(Date.parse(t.due)) ||
          new Date(t.due).toISOString().slice(0, 10) !== t.due)) ||
      !string(t.createdAt) ||
      !string(t.updatedAt) ||
      Number.isNaN(Date.parse(t.createdAt)) ||
      Number.isNaN(Date.parse(t.updatedAt)) ||
      !Array.isArray(t.subtasks)
    )
      throw new Error("The backup contains an invalid task.");
    const subIds = new Set<string>();
    for (const s of t.subtasks) {
      if (
        !s ||
        !string(s.id) ||
        !s.id ||
        subIds.has(s.id) ||
        !string(s.title) ||
        !s.title.trim() ||
        typeof s.done !== "boolean"
      )
        throw new Error("The backup contains an invalid subtask.");
      subIds.add(s.id);
    }
    taskIds.add(t.id);
    numbers.add(t.number);
  }
  return w;
}
export const STORAGE_KEY = "projectx.workspace.v1";
export function userStorageKey(userId: string): string {
  return `${STORAGE_KEY}.${userId}`;
}
export function loadWorkspace(storageKey = STORAGE_KEY): {
  workspace: Workspace;
  error: string;
} {
  try {
    const raw = localStorage.getItem(storageKey);
    return {
      workspace: raw ? validateWorkspace(JSON.parse(raw)) : createWorkspace(),
      error: "",
    };
  } catch {
    return {
      workspace: createWorkspace(),
      error:
        "Your saved workspace could not be read. To protect it, automatic saving is paused. Export a recovery copy before restoring a backup.",
    };
  }
}

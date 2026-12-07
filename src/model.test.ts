import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createWorkspace,
  validateWorkspace,
  isToday,
  localDate,
  type Task,
} from "./model.ts";
const task = (): Task => ({
  id: "task-1",
  number: 1,
  title: "Test task",
  projectId: "personal",
  description: "",
  status: "To do",
  priority: "High",
  due: "2026-12-07",
  createdAt: "2026-12-01T12:00:00Z",
  updatedAt: "2026-12-01T12:00:00Z",
  subtasks: [{ id: "sub-1", title: "Step one", done: false }],
});
test("workspace backups round-trip with projects, notes, tasks and subtasks", () => {
  const w = createWorkspace();
  w.nextNumber = 2;
  w.tasks.push(task());
  w.projects[0].notes = "A project note";
  assert.deepEqual(validateWorkspace(JSON.parse(JSON.stringify(w))), w);
});
test("backup validation rejects missing references and duplicate IDs", () => {
  const w = createWorkspace();
  w.nextNumber = 2;
  w.tasks.push({ ...task(), projectId: "missing" });
  assert.throws(() => validateWorkspace(w));
  w.tasks = [task(), task()];
  assert.throws(() => validateWorkspace(w));
});
test("backup validation rejects unsafe enums, dates, and counters", () => {
  for (const patch of [
    { status: "unknown" },
    { priority: "Critical" },
    { due: "2026-02-30" },
    { number: 3 },
    { subtasks: [{ id: "x", title: "Step", done: "yes" }] },
  ]) {
    const w = createWorkspace();
    w.nextNumber = 2;
    w.tasks = [{ ...task(), ...patch } as Task];
    assert.throws(() => validateWorkspace(w));
  }
});
test("Today includes overdue and due tasks but excludes done, future and unscheduled tasks", () => {
  const t = task();
  assert.equal(isToday(t, "2026-12-07"), true);
  assert.equal(isToday(t, "2026-12-08"), true);
  assert.equal(isToday(t, "2026-12-06"), false);
  assert.equal(isToday({ ...t, status: "Done" }, "2026-12-08"), false);
  assert.equal(isToday({ ...t, due: "" }, "2026-12-08"), false);
});
test("date keys use the local calendar date", () => {
  assert.equal(localDate(new Date(2026, 11, 7, 0, 0)), "2026-12-07");
});

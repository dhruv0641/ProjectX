import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorkspace, type Task } from "./model.ts";
import { shouldSeedCloud } from "./sync.ts";

function withTask() {
  const workspace = createWorkspace();
  workspace.nextNumber = 2;
  workspace.tasks.push({
    id: "task-1", number: 1, title: "Phone task", description: "",
    projectId: "personal", status: "To do", priority: "Medium", due: "",
    subtasks: [], createdAt: "2026-12-07T10:00:00Z", updatedAt: "2026-12-07T10:00:00Z",
  } satisfies Task);
  return workspace;
}

test("a local task seeds a missing account workspace", () => {
  assert.equal(shouldSeedCloud(withTask(), null), true);
});

test("a deleted task is not resurrected from another device", () => {
  assert.equal(shouldSeedCloud(withTask(), createWorkspace()), false);
});

test("an empty device does not overwrite an account workspace", () => {
  assert.equal(shouldSeedCloud(createWorkspace(), withTask()), false);
  assert.equal(shouldSeedCloud(createWorkspace(), null), false);
});

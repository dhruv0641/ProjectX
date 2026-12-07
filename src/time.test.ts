import assert from "node:assert/strict";
import test from "node:test";
import { activeEntry, elapsedMs, formatDuration, totalMs, totalSinceMs, type TimeEntry } from "./time.ts";

const entries: TimeEntry[] = [
  { id: "1", task_id: "a", project_id: "p", started_at: "2026-12-07T08:00:00Z", ended_at: "2026-12-07T08:30:00Z" },
  { id: "2", task_id: "a", project_id: "p", started_at: "2026-12-07T09:00:00Z", ended_at: null },
];

test("completed and running sessions sum without mutating stored time", () => {
  assert.equal(elapsedMs(entries[0]), 1_800_000);
  assert.equal(totalMs(entries, Date.parse("2026-12-07T09:15:00Z")), 2_700_000);
  assert.equal(activeEntry(entries)?.id, "2");
  assert.equal(totalSinceMs(entries, Date.parse("2026-12-07T08:15:00Z"), Date.parse("2026-12-07T09:15:00Z")), 1_800_000);
});

test("duration displays stable totals and a precise running clock", () => {
  assert.equal(formatDuration(2_700_000), "45m");
  assert.equal(formatDuration(3_661_000, true), "01:01:01");
  assert.equal(formatDuration(-5), "0m");
});

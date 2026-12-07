import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test.beforeEach(async ({ page }) => {
  await page.goto("/qa.html");
});

test("task create, edit, status, delete, undo and reload", async ({ page }) => {
  await page.getByRole("button", { name: "New task" }).click();
  await page.getByRole("textbox", { name: "Task title" }).fill("Delete regression task");
  await page.getByRole("button", { name: "Create task" }).click();
  await expect(page.locator(".task-card").filter({ hasText: "Delete regression task" })).toHaveCount(1);

  await page.getByRole("combobox", { name: "Status of Delete regression task" }).selectOption("In progress");
  await expect(page.locator(".board-column.in-progress .task-card")).toContainText("Delete regression task");

  await page.getByRole("button", { name: "Edit Delete regression task" }).click();
  await page.getByRole("textbox", { name: "Task title" }).fill("Edited regression task");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.locator(".task-card")).toContainText("Edited regression task");

  await page.getByRole("button", { name: "Edit Edited regression task" }).click();
  await page.getByRole("button", { name: "Delete task" }).click();
  await expect(page.locator(".task-card")).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".task-card")).toHaveCount(0);
});

test("task deletion can be undone", async ({ page }) => {
  await page.getByRole("button", { name: "New task" }).click();
  await page.getByRole("textbox", { name: "Task title" }).fill("Undo me");
  await page.getByRole("button", { name: "Create task" }).click();
  await page.getByRole("button", { name: "Edit Undo me" }).click();
  await page.getByRole("button", { name: "Delete task" }).click();
  await expect(page.locator(".task-card")).toHaveCount(0);
  await page.getByRole("button", { name: "Undo delete" }).click();
  await expect(page.locator(".task-card")).toContainText("Undo me");
});

test("new tasks default to tracking status and can opt out", async ({ page }) => {
  await page.getByRole("button", { name: "New task" }).click();
  await expect(page.getByRole("checkbox", { name: "Start timer when this task is created" })).toBeChecked();
  await expect(page.getByRole("combobox", { name: "Status", exact: true })).toHaveValue("In progress");
  await page.getByRole("textbox", { name: "Task title" }).fill("Focused task");
  await page.getByRole("button", { name: "Create task" }).click();
  await expect(page.locator(".board-column.in-progress .task-card")).toContainText("Focused task");
  await page.getByRole("button", { name: "New task" }).click();
  await page.getByRole("checkbox", { name: "Start timer when this task is created" }).uncheck();
  await expect(page.getByRole("combobox", { name: "Status", exact: true })).toHaveValue("To do");
  await page.getByRole("textbox", { name: "Task title" }).fill("Later task");
  await page.getByRole("button", { name: "Create task" }).click();
  await expect(page.locator(".board-column.to-do .task-card")).toContainText("Later task");
});

test("project notes, search, filtering and backup", async ({ page }) => {
  await page.getByRole("button", { name: "Create project" }).click();
  await page.getByRole("textbox", { name: "Project name" }).fill("QA project");
  await page.getByRole("button", { name: "Create project" }).last().click();
  await expect(page.getByRole("heading", { name: "QA project" })).toBeVisible();

  await page.getByRole("button", { name: "Notes" }).click();
  await page.getByRole("textbox", { name: "Project notes" }).fill("QA note persists");
  await page.getByRole("button", { name: "Save notes" }).click();
  await page.reload();
  await page.getByRole("button", { name: /QA project/ }).click();
  await page.getByRole("button", { name: "Notes" }).click();
  await expect(page.getByRole("textbox", { name: "Project notes" })).toHaveValue("QA note persists");

  await page.getByRole("button", { name: "Board" }).click();
  await page.getByRole("button", { name: "New task" }).click();
  await page.getByRole("textbox", { name: "Task title" }).fill("Searchable task");
  await page.getByRole("combobox", { name: "Priority", exact: true }).selectOption("High");
  await page.getByRole("button", { name: "Create task" }).click();
  await page.getByRole("textbox", { name: "Search tasks" }).fill("missing");
  await expect(page.locator(".task-card")).toHaveCount(0);
  await page.getByRole("textbox", { name: "Search tasks" }).fill("Searchable");
  await expect(page.locator(".task-card")).toHaveCount(1);
  await page.getByRole("combobox", { name: "Filter by priority" }).selectOption("Low");
  await expect(page.locator(".task-card")).toHaveCount(0);
  await page.getByRole("combobox", { name: "Filter by priority" }).selectOption("High");
  await expect(page.locator(".task-card")).toHaveCount(1);

  await page.getByRole("button", { name: "Workspace settings" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: /Export workspace/ }).click();
  expect((await download).suggestedFilename()).toMatch(/^projectx-backup-.*\.json$/);
});

test("subtasks, due today and list view", async ({ page }) => {
  const today = await page.evaluate(() => {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  });
  await page.getByRole("button", { name: "New task" }).click();
  await page.getByRole("textbox", { name: "Task title" }).fill("Today with subtask");
  await page.getByRole("textbox", { name: "New subtask" }).fill("First step");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("textbox", { name: "Due date" }).fill(today);
  await page.getByRole("button", { name: "Create task" }).click();
  await page.getByRole("navigation", { name: "Workspace" }).getByRole("button", { name: /Today/ }).click();
  await expect(page.locator(".task-card")).toContainText("Today with subtask");
  await page.getByRole("button", { name: "List" }).click();
  await expect(page.locator(".task-list")).toContainText("Today with subtask");
  await page.getByRole("button", { name: "Today with subtask", exact: true }).click();
  await page.locator(".subtask input[type=checkbox]").check();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.locator(".task-list")).toContainText("1/1");
});

test("backup restores a deleted task", async ({ page }) => {
  await page.getByRole("button", { name: "New task" }).click();
  await page.getByRole("textbox", { name: "Task title" }).fill("Backup task");
  await page.getByRole("button", { name: "Create task" }).click();
  await page.getByRole("button", { name: "Workspace settings" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Export workspace/ }).click();
  const download = await downloadPromise;
  const backup = await readFile(await download.path());
  await page.getByRole("button", { name: "Close dialog" }).click();

  await page.getByRole("button", { name: "Edit Backup task" }).click();
  await page.getByRole("button", { name: "Delete task" }).click();
  await expect(page.locator(".task-card")).toHaveCount(0);
  await page.getByRole("button", { name: "Workspace settings" }).click();
  page.once("dialog", (dialog) => void dialog.accept());
  await page.locator('input[type="file"]').setInputFiles({ name: "projectx-backup.json", mimeType: "application/json", buffer: backup });
  await expect(page.locator(".task-card")).toContainText("Backup task");
});

test("an empty project can be deleted", async ({ page }) => {
  await page.getByRole("button", { name: "Create project" }).click();
  await page.getByRole("textbox", { name: "Project name" }).fill("Temporary project");
  await page.getByRole("button", { name: "Create project" }).last().click();
  await expect(page.getByRole("heading", { name: "Temporary project" })).toBeVisible();
  await page.getByRole("button", { name: "Project settings" }).click();
  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("button", { name: "Delete project" }).click();
  await expect(page.getByRole("heading", { name: "Temporary project" })).toHaveCount(0);
});

test("project editing and task sort", async ({ page }) => {
  await page.getByRole("button", { name: "Create project" }).click();
  await page.getByRole("textbox", { name: "Project name" }).fill("First name");
  await page.getByRole("button", { name: "Create project" }).last().click();
  await page.getByRole("button", { name: "Project settings" }).click();
  await page.getByRole("textbox", { name: "Project name" }).fill("Renamed project");
  await page.getByRole("button", { name: "Save project" }).click();
  await expect(page.getByRole("heading", { name: "Renamed project" })).toBeVisible();

  for (const [title, priority] of [["Low task", "Low"], ["High task", "High"]]) {
    await page.getByRole("button", { name: "New task" }).click();
    await page.getByRole("textbox", { name: "Task title" }).fill(title);
    await page.getByRole("combobox", { name: "Priority", exact: true }).selectOption(priority);
    await page.getByRole("button", { name: "Create task" }).click();
  }
  await page.getByRole("combobox", { name: "Sort tasks" }).selectOption("priority");
  await expect(page.locator(".board-column.in-progress .task-title")).toHaveText(["High task", "Low task"]);
});

test("desktop drag moves a task between columns", async ({ page }) => {
  await page.getByRole("button", { name: "New task" }).click();
  await page.getByRole("textbox", { name: "Task title" }).fill("Drag me");
  await page.getByRole("button", { name: "Create task" }).click();
  await page.locator(".board-column.in-progress .task-card").dragTo(page.locator(".board-column.done .column-tasks"));
  await expect(page.locator(".board-column.done .task-card")).toContainText("Drag me");
});

test("entry theme and password visibility", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Use dark theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("textbox", { name: "Password" }).fill("example-password");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(page.getByRole("textbox", { name: "Password" })).toHaveAttribute("type", "text");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("install guidance appears when the browser has no prompt", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Install ProjectX" }).click();
  await expect(page.getByRole("status")).toContainText("browser menu");
  await page.getByRole("button", { name: "Close install instructions" }).click();
  await expect(page.getByText("browser menu")).toHaveCount(0);
});

test("install button opens a browser install prompt", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    const event = new Event("beforeinstallprompt", { cancelable: true }) as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: "accepted" }>;
    };
    event.prompt = async () => { document.body.dataset.prompted = "yes"; };
    event.userChoice = Promise.resolve({ outcome: "accepted" });
    window.dispatchEvent(event);
  });
  await page.getByRole("button", { name: "Install ProjectX" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-prompted", "yes");
  await expect(page.getByRole("button", { name: "Install ProjectX" })).toHaveCount(0);
});

test.describe("mobile", () => {
test.use({ viewport: { width: 390, height: 844 } });
test("mobile navigation and task deletion", async ({ page }) => {
  await expect(page.getByRole("button", { name: "Install ProjectX" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(page.getByRole("navigation", { name: "Workspace" })).toBeVisible();
  await page.getByRole("button", { name: "Close navigation" }).click();
  await page.getByRole("button", { name: "New task" }).click();
  await page.getByRole("textbox", { name: "Task title" }).fill("Mobile task");
  await page.getByRole("button", { name: "Create task" }).click();
  await expect(page.locator(".task-card")).toContainText("Mobile task");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await page.getByRole("button", { name: "Edit Mobile task" }).click();
  await page.getByRole("button", { name: "Delete task" }).click();
  await expect(page.locator(".task-card")).toHaveCount(0);
});
test("small phone keeps install and login controls on screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Install ProjectX" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});
});

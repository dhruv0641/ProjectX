import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./qa",
  testMatch: "*.spec.ts",
  use: { baseURL: "http://127.0.0.1:4173", channel: "chrome" },
  webServer: { command: "npm run dev -- --port 4173 --strictPort", url: "http://127.0.0.1:4173/qa.html", reuseExistingServer: false },
  workers: 1,
  reporter: "list",
});

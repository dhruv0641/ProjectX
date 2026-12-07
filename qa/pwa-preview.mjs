import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const browser = await chromium.launch({ channel: "chrome" });
const baseUrl = process.env.PWA_BASE_URL ?? "http://127.0.0.1:4174/";
try {
  const context = await browser.newContext({ serviceWorkers: "allow" });
  const page = await context.newPage();
  await page.goto(baseUrl);
  const manifestUrl = await page.locator('link[rel="manifest"]').getAttribute("href");
  assert.ok(manifestUrl, "Manifest link is missing");
  const manifest = await (await page.request.get(new URL(manifestUrl, page.url()).href)).json();
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "/");
  for (const size of ["192x192", "512x512"]) {
    const icon = manifest.icons.find((item) => item.sizes === size);
    assert.ok(icon, `${size} icon is missing`);
    assert.equal((await page.request.get(new URL(icon.src, page.url()).href)).status(), 200);
  }
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  assert.match(await page.title(), /ProjectX/);
  assert.match(await page.locator("body").innerText(), /Your personal/);
  console.log("PWA manifest, icons, service worker, and offline shell passed");
} finally {
  await browser.close();
}

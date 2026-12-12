import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests (e2e/). Gentle on Rob's computer by design:
 * - one worker and one browser, tests run one after another;
 * - never starts its own server: it uses the dev server already running on
 *   :3000 (or BASE_URL, e.g. https://myrtlebible.org for a live check), so no
 *   stray `next` processes are left behind;
 * - every test and the whole run have time limits, so nothing hangs.
 * Run: npm run test:e2e   (live: npm run test:e2e:live)
 */
const baseURL = process.env.BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  fullyParallel: false,
  retries: 0,
  forbidOnly: true,
  // Dev pages are compiled on first visit, and some take a while to make.
  timeout: 120_000,
  expect: { timeout: 15_000 },
  globalTimeout: 30 * 60_000,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    navigationTimeout: 90_000,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});

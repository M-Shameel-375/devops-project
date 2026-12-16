import { defineConfig, devices } from "@playwright/test";

import { loadTestEnv } from "./tests/e2e/helpers/test-env";

loadTestEnv();

const PORT = 3100;

/**
 * Browser tests: a real Chromium opens the app and clicks through it like a member.
 *
 * - "public" needs no account: pages, sign-in errors, redirects, API protection, headers.
 * - "setup" signs the test accounts in once and saves their sessions.
 * - "member" and "admin" reuse those sessions. They are skipped when the test
 *   accounts aren't set in .env.test.local (see tests/README.md).
 *
 * The app runs as a production build (`pnpm build` first), because dev mode
 * builds each page on first visit and makes every test slow.
 */
export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "tests/e2e/.results",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { outputFolder: "tests/e2e/.report", open: "never" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    ...devices["Desktop Chrome"],
  },
  projects: [
    { name: "public", testMatch: /public\/.*\.spec\.ts/ },
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    { name: "member", testMatch: /member\/.*\.spec\.ts/, dependencies: ["setup"] },
    { name: "admin", testMatch: /admin\/.*\.spec\.ts/, dependencies: ["setup"] },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `pnpm exec next start -p ${PORT}`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: true,
        timeout: 120_000,
      },
});

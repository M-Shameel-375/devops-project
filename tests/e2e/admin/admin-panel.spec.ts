import { expect } from "@playwright/test";

import { openAndSettle, watchForProblems } from "../helpers/page-checks";
import { signedInTest } from "../helpers/signed-in";

const test = signedInTest("admin");

/** Every admin page in the side menu. */
const ADMIN_PAGES = [
  "/admin",
  "/admin/users",
  "/admin/users/activity",
  "/admin/users/requests",
  "/admin/peer/listings",
  "/admin/peer/swaps",
  "/admin/peer/sessions",
  "/admin/peer/catalog",
  "/admin/ai",
  "/admin/safety/reports",
  "/admin/safety/chats",
  "/admin/administrators",
  "/admin/logs",
  "/admin/account",
];

test.describe("every admin page opens without errors", () => {
  for (const path of ADMIN_PAGES) {
    test(path, async ({ page }) => {
      const watch = watchForProblems(page);
      await openAndSettle(page, path);
      await expect(page.locator("#admin-email")).toHaveCount(0);
      await watch.assertHealthy();
    });
  }
});

test.describe("admin APIs", () => {
  for (const url of ["/api/admin/overview", "/api/admin/users", "/api/admin/audit", "/api/admin/reports", "/api/admin/chats", "/api/admin/listings", "/api/admin/swaps", "/api/admin/ai"]) {
    test(`GET ${url}`, async ({ request }) => {
      const response = await request.get(url);
      expect(response.status(), await response.text()).toBe(200);
    });
  }

  test("the admin session is separate: it doesn't sign you in to the member app", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe("exports", () => {
  test("the users table can be exported as CSV", async ({ page }) => {
    await openAndSettle(page, "/admin/users");
    await page.getByRole("button", { name: /export/i }).first().click();
    await page.getByText("CSV", { exact: true }).first().click();
    const download = page.waitForEvent("download");
    await page.getByRole("dialog").getByRole("button", { name: /export|download/i }).last().click();
    expect((await download).suggestedFilename()).toMatch(/\.csv$/);
  });
});

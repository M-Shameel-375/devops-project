import fs from "node:fs";
import path from "node:path";

import { expect, test as setup } from "@playwright/test";

import { account, sessionFile, type Role } from "./helpers/test-env";

/**
 * Signs each test account in once and saves the session, so the member and admin
 * tests start already signed in. Accounts that aren't set up are skipped.
 */
for (const role of ["member", "partner"] as Role[]) {
  setup(`sign in as ${role}`, async ({ page }) => {
    const details = account(role);
    setup.skip(!details, `Add E2E_${role.toUpperCase()}_EMAIL and _PASSWORD to .env.test.local`);

    await page.goto("/login");
    await page.getByPlaceholder("name@example.com").fill(details!.email);
    await page.getByPlaceholder("Enter your password").fill(details!.password);
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await page.waitForURL(/\/(dashboard|welcome)/, { timeout: 30_000 });
    expect(page.url(), "Finish the welcome steps for this test account once, by hand.").toContain("/dashboard");

    fs.mkdirSync(path.dirname(sessionFile(role)), { recursive: true });
    await page.context().storageState({ path: sessionFile(role) });
  });
}

setup("sign in as admin", async ({ page }) => {
  const details = account("admin");
  setup.skip(!details, "Add E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to .env.test.local");

  await page.goto("/admin");
  await page.locator("#admin-email").fill(details!.email);
  await page.locator("#admin-password").fill(details!.password);
  await page.getByRole("button", { name: /^sign in$/i }).click();
  await expect(page.getByRole("link", { name: "Audit log" }).first()).toBeAttached({ timeout: 30_000 });

  fs.mkdirSync(path.dirname(sessionFile("admin")), { recursive: true });
  await page.context().storageState({ path: sessionFile("admin") });
});

import { expect, test } from "@playwright/test";

import { watchForProblems } from "../helpers/page-checks";

/** Pages anyone can open. Each must load without errors. */
const PUBLIC_PAGES = ["/", "/login", "/signup", "/forgot-password", "/terms", "/privacy", "/admin", "/features/swap", "/features/mentor", "/features/projects", "/features/ai"];

/** Pages that need an account. Visitors must be sent to sign in, and come back after. */
const PRIVATE_PAGES = ["/dashboard", "/skills", "/skills/new", "/matches", "/explore", "/swaps", "/messages", "/sessions", "/account/profile", "/account/security", "/account/preferences", "/account/support", "/welcome"];

test.describe("public pages", () => {
  for (const path of PUBLIC_PAGES) {
    test(`${path} loads without errors`, async ({ page }) => {
      const watch = watchForProblems(page);
      const response = await page.goto(path);
      expect(response?.status()).toBeLessThan(400);
      await expect(page.locator("body")).not.toBeEmpty();
      await watch.assertHealthy();
    });
  }

  test("the landing page links to sign in and sign up", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('a[href="/login"]').first()).toBeAttached();
    await expect(page.locator('a[href="/signup"]').first()).toBeAttached();
  });

  test("an unknown public profile shows not found", async ({ page }) => {
    const response = await page.goto("/u/no_such_member_e2e");
    expect(response?.status()).toBe(404);
  });
});

test.describe("private pages need sign-in", () => {
  for (const path of PRIVATE_PAGES) {
    test(`${path} sends visitors to sign in`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
      if (path !== "/welcome") expect(new URL(page.url()).searchParams.get("next")).toBe(path);
    });
  }
});

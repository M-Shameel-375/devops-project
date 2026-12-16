import { expect } from "@playwright/test";

import { openAndSettle, watchForProblems } from "../helpers/page-checks";
import { signedInTest } from "../helpers/signed-in";

const test = signedInTest("member");

/**
 * Every page a member can open, with a heading or text that proves it rendered.
 * This is the crash check: any page error, server error or error screen fails it.
 */
const PAGES: { path: string; shows: RegExp }[] = [
  // New accounts see "Welcome to Skill-Verse", returning ones "Welcome back".
  { path: "/dashboard", shows: /welcome (back|to skill-verse)/i },
  { path: "/skills", shows: /my skills|skills/i },
  { path: "/skills/new", shows: /create a swap post/i },
  { path: "/matches", shows: /matches/i },
  { path: "/explore", shows: /explore/i },
  { path: "/swaps", shows: /swap requests|received/i },
  { path: "/messages", shows: /messages|chats|conversations/i },
  { path: "/sessions", shows: /sessions/i },
  { path: "/account/profile", shows: /profile/i },
  { path: "/account/security", shows: /sign-in and security/i },
  { path: "/account/preferences", shows: /preferences/i },
  { path: "/account/support", shows: /help and support/i },
];

test.describe("every member page opens without errors", () => {
  for (const { path, shows } of PAGES) {
    test(path, async ({ page }) => {
      const watch = watchForProblems(page);
      await openAndSettle(page, path);
      await expect(page.getByRole("main").getByText(shows).first()).toBeVisible();
      await watch.assertHealthy();
    });
  }
});

test.describe("fast pages", () => {
  test("a page seen before shows its data straight away after a reload", async ({ page }) => {
    await openAndSettle(page, "/swaps");
    await page.reload();
    // The saved copy appears before the network answers, so no skeleton is shown.
    await expect(page.locator('[role="status"][aria-label^="Loading"]')).toHaveCount(0, { timeout: 1_500 });
  });

  test("moving between pages from the menu never shows an error", async ({ page }) => {
    const watch = watchForProblems(page);
    await openAndSettle(page, "/dashboard");
    for (const label of ["My skills", "Find matches", "Explore", "Swap requests", "Sessions", "Messages"]) {
      await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: label }).click();
      await page.waitForLoadState("networkidle");
    }
    await watch.assertHealthy();
  });
});

test.describe("member APIs answer", () => {
  for (const url of ["/api/me/overview", "/api/me/notifications", "/api/me/preferences", "/api/me/portfolio", "/api/me/sessions", "/api/me/support", "/api/me/skills", "/api/me/skills/catalog", "/api/explore?type=all", "/api/matches", "/api/swaps", "/api/sessions", "/api/chat", "/api/me/blocks"]) {
    test(`GET ${url}`, async ({ request }) => {
      const response = await request.get(url);
      expect(response.status(), await response.text()).toBe(200);
    });
  }

  test("a member can't use the admin APIs", async ({ request }) => {
    for (const url of ["/api/admin/overview", "/api/admin/users"]) expect([401, 403]).toContain((await request.get(url)).status());
  });
});

test("explore: a card opens a quick look, then its own page, and back returns to the same card", async ({ page }) => {
  const watch = watchForProblems(page);
  await openAndSettle(page, "/explore");
  const cards = page.locator("article[id^=listing-]");
  test.skip((await cards.count()) === 0, "No posts to open");

  const card = cards.nth(Math.min(3, (await cards.count()) - 1));
  const id = await card.getAttribute("id");
  await card.locator("h3 button").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("link", { name: /More details/ }).click();
  await expect(page.getByText("The swap")).toBeVisible({ timeout: 15_000 });

  await page.goBack();
  await expect(page.locator(`#${id}`)).toBeInViewport();
  await watch.assertHealthy();
});

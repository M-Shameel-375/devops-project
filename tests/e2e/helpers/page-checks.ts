import { expect, type Page } from "@playwright/test";

/**
 * Watches a page for the problems a member would notice: a crash in the page's code,
 * a server error from our API, or the Next.js error screen.
 * Call it before navigating, then `assertHealthy()` once the page has settled.
 */
export function watchForProblems(page: Page) {
  const problems: string[] = [];

  page.on("pageerror", (error) => problems.push(`Page crashed: ${error.message}`));
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (url.pathname.startsWith("/api/") && response.status() >= 500) problems.push(`Server error ${response.status()} from ${url.pathname}`);
  });

  return {
    problems,
    async assertHealthy() {
      await expect(page.getByText(/Application error|Unhandled Runtime Error|This page couldn.t load/i)).toHaveCount(0);
      expect(problems, problems.join("\n")).toEqual([]);
    },
  };
}

/** Opens a page and waits until its loading skeletons are gone. */
export async function openAndSettle(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  // Skeletons are marked role="status" with a "Loading…" label.
  await expect(page.locator('[aria-busy="true"], [role="status"][aria-label^="Loading"]')).toHaveCount(0, { timeout: 15_000 });
}

/** A short random tag, so data made by a test is easy to recognise and clean up. */
export const testTag = () => `e2e-${Date.now().toString(36)}`;

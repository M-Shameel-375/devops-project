import { expect } from "@playwright/test";

import type { SkillCatalog, SkillListing } from "@/modules/peer-to-peer/lib/skills";
import { openAndSettle, testTag, watchForProblems } from "../helpers/page-checks";
import { callApi, signedInTest } from "../helpers/signed-in";

const test = signedInTest("member");

/** A learning post the test can make and remove again, using a catalog skill the member hasn't listed. */
async function freeCatalogSkill(api: Parameters<typeof callApi>[0]) {
  const [catalog, live, archived] = await Promise.all([
    callApi<SkillCatalog>(api, "GET", "/api/me/skills/catalog"),
    callApi<SkillListing[]>(api, "GET", "/api/me/skills"),
    callApi<SkillListing[]>(api, "GET", "/api/me/skills?archived=1"),
  ]);
  const used = new Set([...live, ...archived].filter((item) => item.type === "learn").map((item) => item.skillId));
  const skill = catalog.skills.find((item) => !used.has(item.id)) ?? catalog.skills.find((item) => !live.some((row) => row.type === "learn" && row.skillId === item.id));
  if (!skill) throw new Error("Every catalog skill is already a learning post for this account.");
  return skill;
}

const post = (skillId: string, tag: string) => ({
  type: "learn",
  skillId,
  level: "beginner",
  years: null,
  description: `Automated test post ${tag}. It is removed when the test ends.`,
  availability: ["weekends"],
  format: "either",
  visibility: "public",
  exchangeSkillIds: [],
  openToAny: false,
  languages: ["english"],
  sessionMinutes: 60,
});

test.describe("skill posts", () => {
  test("create, hide, show and remove a post, and see each change on the page", async ({ page, request }) => {
    const watch = watchForProblems(page);
    const tag = testTag();
    const skill = await freeCatalogSkill(request);
    const { id } = await callApi<{ id: string }>(request, "POST", "/api/me/skills", post(skill.id, tag));

    try {
      await openAndSettle(page, "/skills");
      await expect(page.getByRole("main").getByText(skill.name).first()).toBeVisible();

      await callApi(request, "PATCH", `/api/me/skills/${id}`, { visibility: "hidden" });
      expect((await callApi<SkillListing>(request, "GET", `/api/me/skills/${id}`)).visibility).toBe("hidden");

      await callApi(request, "PATCH", `/api/me/skills/${id}`, { visibility: "public" });
      expect((await callApi<SkillListing>(request, "GET", `/api/me/skills/${id}`)).visibility).toBe("public");

      await openAndSettle(page, `/skills/${id}`);
      await expect(page.getByRole("main").getByText(skill.name).first()).toBeVisible();
    } finally {
      await callApi(request, "DELETE", `/api/me/skills/${id}`);
    }

    const archived = await callApi<SkillListing[]>(request, "GET", "/api/me/skills?archived=1");
    expect(archived.some((item) => item.id === id)).toBe(true);
    await watch.assertHealthy();
  });

  test("the same skill can't be listed twice in one direction", async ({ request }) => {
    const skill = await freeCatalogSkill(request);
    const { id } = await callApi<{ id: string }>(request, "POST", "/api/me/skills", post(skill.id, testTag()));
    try {
      const again = await request.post("/api/me/skills", { data: post(skill.id, testTag()) });
      expect(again.status()).toBe(409);
    } finally {
      await callApi(request, "DELETE", `/api/me/skills/${id}`);
    }
  });

  test("bad details are refused with a reason", async ({ request }) => {
    const response = await request.post("/api/me/skills", { data: { ...post("not-an-id", "x"), level: "guru" } });
    expect(response.status()).toBe(400);
    expect((await response.json()).error).toBeTruthy();
  });

  test("a teaching post must say what it wants in return", async ({ request }) => {
    const skill = await freeCatalogSkill(request);
    const response = await request.post("/api/me/skills", { data: { ...post(skill.id, "x"), type: "teach", years: 1 } });
    expect(response.status()).toBe(400);
  });
});

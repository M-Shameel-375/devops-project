import { expect, type APIRequestContext } from "@playwright/test";

import type { SkillCatalog, SkillListing } from "@/modules/peer-to-peer/lib/skills";
import type { PersonProfile, SwapBoard } from "@/modules/peer-to-peer/lib/swaps";
import type { ConversationSummary } from "@/shared/chat/chat";
import { openAndSettle, testTag, watchForProblems } from "../helpers/page-checks";
import { callApi, hasSession, openAs, signedInTest } from "../helpers/signed-in";
import { account } from "../helpers/test-env";

const test = signedInTest("member");

/** A live teaching post, made for the test when the account has none. Returns its skill id and a clean-up. */
async function teachingSkill(api: APIRequestContext, tag: string) {
  const live = await callApi<SkillListing[]>(api, "GET", "/api/me/skills");
  const existing = live.find((item) => item.type === "teach" && item.visibility === "public" && item.moderation.status === "active");
  if (existing) return { skillId: existing.skillId, cleanUp: async () => undefined };

  const catalog = await callApi<SkillCatalog>(api, "GET", "/api/me/skills/catalog");
  const skill = catalog.skills.find((item) => !live.some((row) => row.type === "teach" && row.skillId === item.id))!;
  const { id } = await callApi<{ id: string }>(api, "POST", "/api/me/skills", {
    type: "teach", skillId: skill.id, level: "intermediate", years: 1, description: `Automated test post ${tag}.`, availability: ["weekends"],
    format: "either", visibility: "public", exchangeSkillIds: [], openToAny: true, languages: ["english"], sessionMinutes: 60,
  });
  return { skillId: skill.id, cleanUp: () => callApi(api, "DELETE", `/api/me/skills/${id}`) };
}

/** Ends any request or swap left between the two accounts by an earlier run. */
async function clearSwapsWith(api: APIRequestContext, personId: string) {
  const board = await callApi<SwapBoard>(api, "GET", "/api/swaps");
  for (const item of [...board.sent, ...board.active].filter((row) => row.person.id === personId)) await callApi(api, "PATCH", `/api/swaps/${item.id}`, { action: "cancel" });
  for (const item of board.received.filter((row) => row.person.id === personId)) await callApi(api, "PATCH", `/api/swaps/${item.id}`, { action: "reject" });
}

test.describe("a full swap between two members", () => {
  test.skip(!hasSession("partner") || !account("partner")?.username || !account("member")?.username, "Needs the partner account, and both usernames, in .env.test.local");
  test.setTimeout(120_000);

  test("request, accept, chat both ways live, then cancel", async ({ page, request, browser }) => {
    const tag = testTag();
    const partner = await openAs(browser, "partner");
    const watch = watchForProblems(page);
    const partnerWatch = watchForProblems(partner.page);
    const cleanUps: (() => Promise<unknown>)[] = [];

    try {
      const partnerProfile = await callApi<PersonProfile>(request, "GET", `/api/people/${account("partner")!.username}`);
      const memberProfile = await callApi<PersonProfile>(partner.api, "GET", `/api/people/${account("member")!.username}`);
      const partnerId = partnerProfile.person.id;
      await clearSwapsWith(request, partnerId);
      await clearSwapsWith(partner.api, memberProfile.person.id);

      const mine = await teachingSkill(request, tag);
      const theirs = await teachingSkill(partner.api, tag);
      cleanUps.push(mine.cleanUp, theirs.cleanUp);

      // 1. The member sends a request. It shows under Sent at once.
      const { id: swapId } = await callApi<{ id: string }>(request, "POST", "/api/swaps", { receiverId: partnerId, teachSkillId: mine.skillId, learnSkillId: theirs.skillId, message: `Hi from the tests ${tag}` });
      cleanUps.push(() => callApi(request, "PATCH", `/api/swaps/${swapId}`, { action: "cancel" }).catch(() => undefined));
      expect((await callApi<SwapBoard>(request, "GET", "/api/swaps")).sent.some((item) => item.id === swapId)).toBe(true);

      // 2. The partner sees it under Received, and accepts it from the page.
      await openAndSettle(partner.page, "/swaps");
      const card = partner.page.getByRole("main").locator("li, article").filter({ hasText: memberProfile.person.name }).filter({ has: partner.page.getByRole("button", { name: "Accept" }) }).last();
      await expect(card).toBeVisible();
      await card.getByRole("button", { name: "Accept" }).click();
      await expect.poll(async () => (await callApi<SwapBoard>(partner.api, "GET", "/api/swaps")).active.find((item) => item.id === swapId)?.conversationId ?? null, { timeout: 15_000 }).not.toBeNull();

      // 3. Both have the chat.
      const chats = await callApi<ConversationSummary[]>(request, "GET", "/api/chat");
      const chat = chats.find((item) => item.swapRequestId === swapId);
      expect(chat?.state).toBe("open");

      // 4. Messages arrive live on the other screen, both ways.
      await openAndSettle(page, `/messages?room=${chat!.id}`);
      await openAndSettle(partner.page, `/messages?room=${chat!.id}`);
      const hello = `Hello ${tag}`;
      await page.getByRole("textbox", { name: /^Message / }).fill(hello);
      await page.keyboard.press("Enter");
      await expect(partner.page.getByRole("log").getByText(hello)).toBeVisible({ timeout: 15_000 });

      const reply = `Reply ${tag}`;
      await partner.page.getByRole("textbox", { name: /^Message / }).fill(reply);
      await partner.page.keyboard.press("Enter");
      await expect(page.getByRole("log").getByText(reply)).toBeVisible({ timeout: 15_000 });

      // 5. Messages are saved: they're still there after a reload.
      await page.reload();
      await expect(page.getByRole("log").getByText(hello)).toBeVisible();
      await expect(page.getByRole("log").getByText(reply)).toBeVisible();

      // 6. Cancelling the swap closes the chat.
      await callApi(request, "PATCH", `/api/swaps/${swapId}`, { action: "cancel" });
      await expect.poll(async () => (await callApi<ConversationSummary[]>(request, "GET", "/api/chat")).find((item) => item.id === chat!.id)?.state).not.toBe("open");

      await watch.assertHealthy();
      await partnerWatch.assertHealthy();
    } finally {
      for (const cleanUp of cleanUps.reverse()) await cleanUp().catch(() => undefined);
      await partner.close();
    }
  });

  test("a member can't send a request to themselves", async ({ request, browser }) => {
    const partner = await openAs(browser, "partner");
    try {
      const me = await callApi<PersonProfile>(partner.api, "GET", `/api/people/${account("member")!.username}`);
      const response = await request.post("/api/swaps", { data: { receiverId: me.person.id, teachSkillId: me.person.id, learnSkillId: me.person.id } });
      expect(response.status()).toBe(400);
    } finally {
      await partner.close();
    }
  });
});

import { expect, type APIRequestContext } from "@playwright/test";

import type { SkillCatalog, SkillListing } from "@/modules/peer-to-peer/lib/skills";
import type { PersonProfile, SwapBoard } from "@/modules/peer-to-peer/lib/swaps";
import type { SwapRoomData } from "@/modules/peer-to-peer/lib/swap-room";
import type { ConversationSummary } from "@/shared/chat/chat";
import { openAndSettle, testTag, watchForProblems } from "../helpers/page-checks";
import { callApi, hasSession, openAs, signedInTest } from "../helpers/signed-in";
import { account } from "../helpers/test-env";

const test = signedInTest("member");

/** At least `count` live teaching posts for this account. Returns their skill ids and a clean-up. */
async function teachingSkills(api: APIRequestContext, count: number, tag: string) {
  const live = await callApi<SkillListing[]>(api, "GET", "/api/me/skills");
  const ids = live.filter((item) => item.type === "teach" && item.visibility === "public" && item.moderation.status === "active").map((item) => item.skillId);
  const made: string[] = [];
  if (ids.length < count) {
    const catalog = await callApi<SkillCatalog>(api, "GET", "/api/me/skills/catalog");
    for (const skill of catalog.skills.filter((item) => !live.some((row) => row.type === "teach" && row.skillId === item.id)).slice(0, count - ids.length)) {
      const { id } = await callApi<{ id: string }>(api, "POST", "/api/me/skills", {
        type: "teach", skillId: skill.id, level: "intermediate", years: 1, description: `Automated test post ${tag}.`, availability: ["weekends"],
        format: "either", visibility: "public", exchangeSkillIds: [], openToAny: true, languages: ["english"], sessionMinutes: 60,
      });
      ids.push(skill.id);
      made.push(id);
    }
  }
  return { ids, cleanUp: async () => { for (const id of made) await callApi(api, "DELETE", `/api/me/skills/${id}`).catch(() => undefined); } };
}

async function clearSwapsWith(api: APIRequestContext, personId: string) {
  const board = await callApi<SwapBoard>(api, "GET", "/api/swaps");
  for (const item of [...board.sent, ...board.active].filter((row) => row.person.id === personId)) await callApi(api, "PATCH", `/api/swaps/${item.id}`, { action: "cancel" });
  for (const item of board.received.filter((row) => row.person.id === personId)) await callApi(api, "PATCH", `/api/swaps/${item.id}`, { action: "reject" });
}

test.describe("two skill swaps with the same person, pause, undo and restart", () => {
  test.skip(!hasSession("partner") || !account("partner")?.username || !account("member")?.username, "Needs the partner account, and both usernames, in .env.test.local");
  test.setTimeout(150_000);

  test("each swap keeps its own plan in one chat, and can pause, end, undo and restart", async ({ page, request, browser }) => {
    const tag = testTag();
    const partner = await openAs(browser, "partner");
    const watch = watchForProblems(page);
    const cleanUps: (() => Promise<unknown>)[] = [];

    try {
      const partnerId = (await callApi<PersonProfile>(request, "GET", `/api/people/${account("partner")!.username}`)).person.id;
      const memberId = (await callApi<PersonProfile>(partner.api, "GET", `/api/people/${account("member")!.username}`)).person.id;
      await clearSwapsWith(request, partnerId);
      await clearSwapsWith(partner.api, memberId);

      const mine = await teachingSkills(request, 1, tag);
      const theirs = await teachingSkills(partner.api, 2, tag);
      cleanUps.push(mine.cleanUp, theirs.cleanUp);
      const [teach] = mine.ids;
      const [learnOne, learnTwo] = theirs.ids;

      // 1. Two separate skill swaps with the same person.
      const one = await callApi<{ id: string }>(request, "POST", "/api/swaps", { receiverId: partnerId, teachSkillId: teach, learnSkillId: learnOne });
      cleanUps.push(() => callApi(request, "PATCH", `/api/swaps/${one.id}`, { action: "cancel" }).catch(() => undefined));
      await callApi(partner.api, "PATCH", `/api/swaps/${one.id}`, { action: "accept" });
      const two = await callApi<{ id: string }>(request, "POST", "/api/swaps", { receiverId: partnerId, teachSkillId: teach, learnSkillId: learnTwo });
      cleanUps.push(() => callApi(request, "PATCH", `/api/swaps/${two.id}`, { action: "cancel" }).catch(() => undefined));
      await callApi(partner.api, "PATCH", `/api/swaps/${two.id}`, { action: "accept" });

      // The same skills can't be open twice.
      const duplicate = await request.post("/api/swaps", { data: { receiverId: partnerId, teachSkillId: teach, learnSkillId: learnOne } });
      expect(duplicate.status()).toBe(409);

      // 2. One chat, and both swaps appear in its plan, each with its own goals.
      const chat = (await callApi<ConversationSummary[]>(request, "GET", "/api/chat")).find((row) => row.person.id === partnerId)!;
      expect(chat.state).toBe("open");
      const room = `/api/chat/${chat.id}/room`;
      const plan = await callApi<SwapRoomData>(request, "GET", `${room}?swap=${two.id}`);
      expect(plan.tracks.filter((track) => track.state === "active").map((track) => track.id).sort()).toEqual([one.id, two.id].sort());
      await callApi(request, "POST", `${room}?swap=${two.id}`, { kind: "goal", teacher: "me", title: `Goal for swap two ${tag}` });
      expect((await callApi<SwapRoomData>(request, "GET", `${room}?swap=${one.id}`)).goals.some((goal) => goal.title.includes(tag))).toBe(false);
      expect((await callApi<SwapRoomData>(request, "GET", `${room}?swap=${two.id}`)).goals.some((goal) => goal.title.includes(tag))).toBe(true);

      // 3. Pause: no new sessions, the partner can ask to resume, only the pauser resumes.
      await callApi(request, "PATCH", `/api/swaps/${one.id}`, { action: "pause" });
      const booking = await partner.api.post(`${room}?swap=${one.id}`, { data: { kind: "meeting", teacher: "me", topic: "Paused test", startsAt: new Date(Date.now() + 86_400_000).toISOString(), minutes: 60 } });
      expect(booking.status()).toBe(409);
      await callApi(partner.api, "PATCH", `/api/swaps/${one.id}`, { action: "ask-resume" });
      expect((await partner.api.patch(`/api/swaps/${one.id}`, { data: { action: "resume" } })).status()).toBe(403);
      await callApi(request, "PATCH", `/api/swaps/${one.id}`, { action: "resume" });

      // 4. Ending one swap keeps the chat open for the other; it can be undone straight away.
      await callApi(request, "PATCH", `/api/swaps/${one.id}`, { action: "cancel" });
      expect((await callApi<ConversationSummary[]>(request, "GET", "/api/chat")).find((row) => row.id === chat.id)?.state).toBe("open");
      await callApi(request, "PATCH", `/api/swaps/${one.id}`, { action: "undo-cancel" });
      expect((await callApi<SwapBoard>(request, "GET", "/api/swaps")).active.some((row) => row.id === one.id)).toBe(true);

      // 5. Ending both closes the chat; a restart, once agreed, brings the swap back with its plan.
      await callApi(request, "PATCH", `/api/swaps/${one.id}`, { action: "cancel" });
      await callApi(request, "PATCH", `/api/swaps/${two.id}`, { action: "cancel" });
      expect((await callApi<ConversationSummary[]>(request, "GET", "/api/chat")).find((row) => row.id === chat.id)?.state).toBe("ended");
      await callApi(partner.api, "PATCH", `/api/swaps/${two.id}`, { action: "restart" });
      await callApi(request, "PATCH", `/api/swaps/${two.id}`, { action: "accept-restart" });
      expect((await callApi<ConversationSummary[]>(request, "GET", "/api/chat")).find((row) => row.id === chat.id)?.state).toBe("open");
      expect((await callApi<SwapRoomData>(request, "GET", `${room}?swap=${two.id}`)).goals.some((goal) => goal.title.includes(tag))).toBe(true);

      // 6. The member ended swap one, so only the partner is offered to ask for it back.
      await openAndSettle(partner.page, `/messages?room=${chat.id}`);
      await expect(partner.page.getByText(/You can ask to bring it back/).first()).toBeVisible({ timeout: 15_000 });
      await openAndSettle(page, `/messages?room=${chat.id}`);
      await expect(page.getByText(/You can ask to bring it back/)).toHaveCount(0);

      // 7. While a swap with the same skills is open again, the old ended one can't come back.
      const again = await callApi<{ id: string }>(request, "POST", "/api/swaps", { receiverId: partnerId, teachSkillId: teach, learnSkillId: learnOne });
      cleanUps.push(() => callApi(request, "PATCH", `/api/swaps/${again.id}`, { action: "cancel" }).catch(() => undefined));
      expect((await partner.api.patch(`/api/swaps/${one.id}`, { data: { action: "restart" } })).status()).toBe(409);

      await watch.assertHealthy();
    } finally {
      for (const cleanUp of cleanUps.reverse()) await cleanUp().catch(() => undefined);
      await partner.close();
    }
  });
});

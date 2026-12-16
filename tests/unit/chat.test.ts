import { describe, expect, it } from "vitest";

import { messagePreview, toChatMessage, type MessageRow } from "@/shared/chat/chat";
import type { LocalMessage } from "@/shared/chat/chat-parts";
import { applyReaction, buildTimeline, mergeMessages, updateMessages, withPin } from "@/modules/peer-to-peer/components/swap-room/thread/thread-utils";

const ME = "user-me";

const row = (fields: Partial<MessageRow> = {}): MessageRow => ({
  id: "m1",
  conversation_id: "c1",
  sender_id: ME,
  content: "Hello",
  message_type: "text",
  media_url: null,
  created_at: "2026-11-20T10:00:00.000Z",
  delivered_at: null,
  read_at: null,
  deleted_at: null,
  reply_to_id: null,
  edited_at: null,
  pinned_at: null,
  is_ai: false,
  ai_prompt: null,
  ...fields,
});

const message = (id: string, createdAt: string, fields: Partial<LocalMessage> = {}): LocalMessage => ({ ...toChatMessage(row({ id, created_at: createdAt }), ME), ...fields });

describe("messages from the database", () => {
  it("marks your own messages as mine", () => {
    expect(toChatMessage(row(), ME).mine).toBe(true);
    expect(toChatMessage(row({ sender_id: "someone-else" }), ME).mine).toBe(false);
  });

  it("hides the content, photo, pin and edit of a deleted message", () => {
    const deleted = toChatMessage(row({ deleted_at: "2026-11-20T11:00:00Z", media_url: "x.png", pinned_at: "2026-11-20T10:30:00Z", edited_at: "2026-11-20T10:10:00Z" }), ME);
    expect(deleted).toMatchObject({ deleted: true, content: "", mediaUrl: null, pinnedAt: null, editedAt: null });
  });

  it("marks AI answers, keeping the question they answer", () => {
    expect(toChatMessage(row({ is_ai: true, ai_prompt: "What is CSS?" }), ME).ai).toEqual({ prompt: "What is CSS?" });
    expect(toChatMessage(row({ is_ai: false }), ME).ai).toBeNull();
  });
});

describe("chat list previews", () => {
  it.each([
    [{ type: "text", content: "Hi", deleted: false, ai: null }, "Hi"],
    [{ type: "text", content: "Hi", deleted: true, ai: null }, "Message deleted"],
    [{ type: "image", content: "", deleted: false, ai: null }, "Sent a photo"],
    [{ type: "image", content: "my notes", deleted: false, ai: null }, "Photo: my notes"],
    [{ type: "code", content: "x = 1", deleted: false, ai: null }, "Sent some code"],
    [{ type: "text", content: "Loops repeat", deleted: false, ai: { prompt: "?" } }, "✨ AI: Loops repeat"],
  ] as const)("%j shows as %j", (input, expected) => {
    expect(messagePreview(input as Parameters<typeof messagePreview>[0])).toBe(expected);
  });
});

describe("merging messages on screen", () => {
  it("keeps time order and never shows a message twice", () => {
    const list = mergeMessages([message("b", "2026-11-20T10:02:00Z")], [message("a", "2026-11-20T10:01:00Z"), message("b", "2026-11-20T10:02:00Z")]);
    expect(list.map((item) => item.id)).toEqual(["a", "b"]);
  });

  it("never moves read or delivered ticks backwards", () => {
    const read = message("a", "2026-11-20T10:00:00Z", { readAt: "2026-11-20T10:05:00Z", deliveredAt: "2026-11-20T10:01:00Z" });
    const [merged] = mergeMessages([read], [message("a", "2026-11-20T10:00:00Z")]);
    expect(merged.readAt).toBe("2026-11-20T10:05:00Z");
    expect(merged.deliveredAt).toBe("2026-11-20T10:01:00Z");
  });

  it("replaces your sending copy with the saved one", () => {
    const [merged] = mergeMessages([message("a", "2026-11-20T10:00:00Z", { pending: true, progress: 40 })], [message("a", "2026-11-20T10:00:00Z")]);
    expect(merged.pending).toBe(false);
    expect(merged.progress).toBeUndefined();
  });

  it("changes only the chosen messages", () => {
    const list = [message("a", "2026-11-20T10:00:00Z"), message("b", "2026-11-20T10:01:00Z")];
    const next = updateMessages(list, ["b"], (item) => ({ ...item, starred: true }));
    expect(next?.map((item) => Boolean(item.starred))).toEqual([false, true]);
  });
});

describe("reactions", () => {
  it("adds your reaction", () => {
    expect(applyReaction([], "👍", true)).toEqual([{ emoji: "👍", count: 1, mine: true }]);
  });

  it("switching your reaction moves it to the new emoji", () => {
    const next = applyReaction([{ emoji: "👍", count: 1, mine: true }], "❤️", true);
    expect(next).toEqual([{ emoji: "❤️", count: 1, mine: true }]);
  });

  it("removing your reaction keeps your partner's", () => {
    const next = applyReaction([{ emoji: "👍", count: 2, mine: true }], null, true);
    expect(next).toEqual([{ emoji: "👍", count: 1, mine: false }]);
  });

  it("your partner reacting the same adds to the count", () => {
    expect(applyReaction([{ emoji: "👍", count: 1, mine: true }], "👍", false)).toEqual([{ emoji: "👍", count: 2, mine: true }]);
  });
});

describe("pinned messages", () => {
  it("keeps the newest pin first and at most three", () => {
    let pins: LocalMessage[] = [];
    for (let minute = 1; minute <= 4; minute++) pins = withPin(pins, message(`p${minute}`, "2026-11-20T10:00:00Z", { pinnedAt: `2026-11-20T10:0${minute}:00Z` }));
    expect(pins.map((item) => item.id)).toEqual(["p4", "p3", "p2"]);
  });

  it("unpinning or deleting removes it from the list", () => {
    const pinned = message("p", "2026-11-20T10:00:00Z", { pinnedAt: "2026-11-20T10:01:00Z" });
    expect(withPin([pinned], { ...pinned, pinnedAt: null })).toEqual([]);
    expect(withPin([pinned], { ...pinned, deleted: true })).toEqual([]);
  });
});

describe("private AI answers between messages", () => {
  const messages = [message("a", "2026-11-20T10:00:00Z"), message("b", "2026-11-20T10:10:00Z")];
  const exchange = { id: "x", question: "What is a loop?", answer: "It repeats code.", createdAt: "2026-11-20T10:05:00Z", sharedMessageId: null };

  it("puts your question and the answer in time order", () => {
    const timeline = buildTimeline(messages, [exchange], "c1", false);
    expect(timeline.map((item) => item.id)).toEqual(["a", "aiq-x", "aia-x", "b"]);
    expect(timeline[2].ai).toEqual({ prompt: "What is a loop?" });
  });

  it("shows only the question while the answer is on its way", () => {
    const timeline = buildTimeline(messages, [{ ...exchange, pending: true }], "c1", false);
    expect(timeline.map((item) => item.id)).toEqual(["a", "aiq-x", "b"]);
  });

  it("leaves out answers older than the loaded messages", () => {
    const timeline = buildTimeline(messages, [{ ...exchange, createdAt: "2026-11-19T10:00:00Z" }], "c1", true);
    expect(timeline.map((item) => item.id)).toEqual(["a", "b"]);
  });
});

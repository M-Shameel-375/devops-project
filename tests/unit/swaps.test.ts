import { describe, expect, it } from "vitest";

import { applySwapAction, RESTART_WINDOW_MS, UNDO_CANCEL_MS, type SwapBoard, type SwapItem } from "@/modules/peer-to-peer/lib/swaps";
import { restartState, skillKey, type TrackRow } from "@/modules/peer-to-peer/server/swap-tracks";

const NOW = Date.parse("2026-11-25T12:00:00Z");

const item = (id: string, direction: SwapItem["direction"], status: SwapItem["status"] = "pending") =>
  ({ id, direction, status, respondedAt: null, cancelledByYou: false }) as SwapItem;

const board: SwapBoard = {
  received: [item("r1", "received"), item("r2", "received")],
  sent: [item("s1", "sent")],
  active: [item("a1", "received", "accepted")],
  history: [],
};

describe("swap request actions update the board at once", () => {
  it("accept moves the request to Active", () => {
    const next = applySwapAction(board, board.received[0], "accept");
    expect(next.received.map((row) => row.id)).toEqual(["r2"]);
    expect(next.active[0]).toMatchObject({ id: "r1", status: "accepted" });
    expect(next.active).toHaveLength(2);
  });

  it.each([
    ["reject", "rejected"],
    ["ignore", "ignored"],
  ] as const)("%s moves the request to History", (action, status) => {
    const next = applySwapAction(board, board.received[1], action);
    expect(next.received.map((row) => row.id)).toEqual(["r1"]);
    expect(next.history[0]).toMatchObject({ id: "r2", status });
  });

  it("withdrawing a sent request marks it cancelled by you", () => {
    const next = applySwapAction(board, board.sent[0], "cancel");
    expect(next.sent).toHaveLength(0);
    expect(next.history[0]).toMatchObject({ id: "s1", status: "cancelled", cancelledByYou: true });
  });

  it("cancelling an active swap removes it from Active", () => {
    const next = applySwapAction(board, board.active[0], "cancel");
    expect(next.active).toHaveLength(0);
    expect(next.history[0].id).toBe("a1");
  });

  it("does not change the original board (so it can be put back)", () => {
    applySwapAction(board, board.received[0], "accept");
    expect(board.received).toHaveLength(2);
    expect(board.active).toHaveLength(1);
  });

  it("stamps the response time", () => {
    const next = applySwapAction(board, board.received[0], "accept");
    expect(next.active[0].respondedAt).not.toBeNull();
  });
});

describe("pause, undo and restart", () => {
  const running = { ...item("p1", "sent", "accepted"), pausedByYou: null, restart: "none", canUndo: false } as SwapItem;
  const withActive: SwapBoard = { ...board, active: [running] };

  it("pause and resume keep the swap in Active", () => {
    const paused = applySwapAction(withActive, running, "pause");
    expect(paused.active[0]).toMatchObject({ id: "p1", pausedByYou: true });
    expect(applySwapAction(paused, paused.active[0], "resume").active[0]).toMatchObject({ pausedByYou: null });
  });

  it("ending a running swap can be undone and restarted", () => {
    const ended = applySwapAction(withActive, running, "cancel");
    expect(ended.history[0]).toMatchObject({ status: "cancelled", canUndo: true, restart: "can-ask" });
    expect(applySwapAction(ended, ended.history[0], "undo-cancel").active[0]).toMatchObject({ id: "p1", status: "accepted" });
    expect(applySwapAction(ended, ended.history[0], "restart").history[0]).toMatchObject({ restart: "asked-by-you" });
  });

  it("withdrawing a request can't be restarted", () => {
    const next = applySwapAction(board, board.sent[0], "cancel");
    expect(next.history[0]).toMatchObject({ canUndo: false, restart: "none" });
  });
});

describe("who can undo or restart an ended swap", () => {
  const ended = (fields: Partial<TrackRow>): TrackRow => ({
    id: "t", sender_id: "me", receiver_id: "them", sender_teach_skill_id: "a", sender_learn_skill_id: "b", status: "cancelled", created_at: "", responded_at: "2026-11-01T00:00:00Z",
    cancelled_by: "me", cancelled_at: new Date(NOW - 5_000).toISOString(), paused_at: null, paused_by: null, resume_requested_at: null, restart_requested_by: null, restart_requested_at: null, ...fields,
  });

  it("the person who ended it can undo for a short time", () => {
    expect(restartState(ended({}), "me", NOW)).toEqual({ canUndo: true, restart: "can-ask" });
    expect(restartState(ended({}), "them", NOW).canUndo).toBe(false);
    expect(restartState(ended({ cancelled_at: new Date(NOW - UNDO_CANCEL_MS - 1000).toISOString() }), "me", NOW).canUndo).toBe(false);
  });

  it("either person can ask to restart within 7 days, then the other answers", () => {
    expect(restartState(ended({ restart_requested_by: "them" }), "me", NOW).restart).toBe("asked-by-them");
    expect(restartState(ended({ restart_requested_by: "me" }), "me", NOW).restart).toBe("asked-by-you");
    expect(restartState(ended({ cancelled_at: new Date(NOW - RESTART_WINDOW_MS - 1000).toISOString() }), "me", NOW).restart).toBe("none");
  });

  it("an ended swap can't come back while the same skills are open again", () => {
    const row = ended({});
    expect(restartState(row, "me", NOW, new Set([skillKey(row)]))).toEqual({ canUndo: false, restart: "none" });
    // The same people and skills, sent the other way round, count as the same swap.
    expect(skillKey({ ...row, sender_id: "them", receiver_id: "me", sender_teach_skill_id: "b", sender_learn_skill_id: "a" })).toBe(skillKey(row));
  });

  it("a swap an admin ended, or a request that was never accepted, can't come back", () => {
    expect(restartState(ended({ cancelled_by: "admin" }), "me", NOW)).toEqual({ canUndo: false, restart: "none" });
    expect(restartState(ended({ responded_at: null }), "me", NOW)).toEqual({ canUndo: false, restart: "none" });
  });
});

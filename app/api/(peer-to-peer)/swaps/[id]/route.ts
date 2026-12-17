import { after, NextResponse } from "next/server";
import * as z from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import type { SwapStatus } from "@/modules/peer-to-peer/lib/swaps";
import { mailSwapAccepted } from "@/modules/peer-to-peer/server/swap-mail";
import { skillNames } from "@/modules/peer-to-peer/server/swap-requests";
import { chatForPair, openSkillKeys, pairSwaps, postPairNotice, reanchorChat, restartState, TRACK_COLUMNS, type TrackRow } from "@/modules/peer-to-peer/server/swap-tracks";
import { isBlockedBetween } from "@/modules/peer-to-peer/server/matching";
import { requireUser } from "@/shared/auth/user-auth";
import { notify, type NotificationType } from "@/shared/notifications/notify";
import { withHttpMetrics } from "@/lib/http-metrics";

const ACTIONS = ["accept", "reject", "ignore", "cancel", "pause", "resume", "ask-resume", "undo-cancel", "restart", "accept-restart", "decline-restart"] as const;
type Action = (typeof ACTIONS)[number];

const bodySchema = z.object({ action: z.enum(ACTIONS), reason: z.string().trim().max(500).optional() });

const NOT_FOUND = { error: "This request wasn't found." };
const CHANGED = { error: "This swap has already changed. Refresh to see where it stands." };

/** Which statuses the request actions can start from, and who may take them. */
const RULES = {
  accept: { from: ["pending", "ignored"], to: "accepted", who: "receiver" },
  reject: { from: ["pending", "ignored"], to: "rejected", who: "receiver" },
  ignore: { from: ["pending"], to: "ignored", who: "receiver" },
  cancel: { from: ["pending", "ignored", "accepted"], to: "cancelled", who: "either" },
} as const satisfies Record<string, { from: SwapStatus[]; to: SwapStatus; who: "receiver" | "either" }>;

type Service = ReturnType<typeof createAdminClient>;

/** Changes the swap only if nobody else changed it first. Null means someone did. */
async function update(service: Service, swap: TrackRow, changes: Record<string, unknown>, extra?: (query: ReturnType<ReturnType<Service["from"]>["update"]>) => typeof query) {
  let query = service.from("swap_requests").update({ ...changes, updated_at: new Date().toISOString() }).eq("id", swap.id).eq("status", swap.status);
  if (extra) query = extra(query);
  return query.select("id").maybeSingle();
}

/** Upcoming sessions in a swap stop when it's paused or ends. */
async function cancelUpcomingSessions(service: Service, swapId: string) {
  await service.from("swap_meetings").update({ status: "cancelled", responded_at: new Date().toISOString() }).eq("swap_request_id", swapId).in("status", ["proposed", "confirmed"]).gt("starts_at", new Date().toISOString());
}

/**
 * Everything you can do with a swap: answer or cancel a request, pause and resume a running swap,
 * undo a cancel for a few seconds, and ask to restart (or agree to restart) a recently ended one.
 */
async function __httpMetrics_PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success) return NextResponse.json(NOT_FOUND, { status: 404 });

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "That action isn't valid." }, { status: 400 });

  const service = createAdminClient();
  const { data: found, error: loadError } = await service.from("swap_requests").select(`${TRACK_COLUMNS}, intro_message`).eq("id", parsed.data).maybeSingle();
  if (loadError) {
    console.error("Failed to load swap.", loadError);
    return NextResponse.json({ error: "Unable to update this swap. If this keeps happening, the latest swap SQL may not have been run." }, { status: 500 });
  }
  const swap = found as TrackRow | null;
  if (!swap || (swap.sender_id !== user.id && swap.receiver_id !== user.id)) return NextResponse.json(NOT_FOUND, { status: 404 });

  const { action, reason } = body.data;
  const isReceiver = swap.receiver_id === user.id;
  const otherId = isReceiver ? swap.sender_id : swap.receiver_id;
  const now = new Date().toISOString();
  const pairRows = await pairSwaps(service, swap.sender_id, swap.receiver_id);
  const restart = restartState(swap, user.id, Date.now(), openSkillKeys(pairRows.filter((row) => row.id !== swap.id)));

  // Blocking shuts the swap down: either person can still end or decline it, nothing else.
  if (!["cancel", "reject", "ignore"].includes(action) && (await isBlockedBetween(service, user.id, otherId))) {
    return NextResponse.json({ error: "One of you blocked the other, so this swap can't continue." }, { status: 403 });
  }

  const [{ data: actor }, names] = await Promise.all([
    service.from("profiles").select("display_name, full_name").eq("id", user.id).maybeSingle(),
    skillNames(service, [swap.sender_teach_skill_id, swap.sender_learn_skill_id]),
  ]);
  const name = actor?.display_name || actor?.full_name || "Your swap partner";
  const first = name.split(" ")[0];
  const label = `${names.get(swap.sender_teach_skill_id) ?? "a skill"} ⇄ ${names.get(swap.sender_learn_skill_id) ?? "a skill"}`;

  let result: { data: unknown; error: { code?: string; message?: string } | null } = { data: null, error: null };
  let notice: string | null = null;
  let message: { type: NotificationType; title: string; body: string; link: string } | null = null;

  switch (action as Action) {
    case "accept":
    case "reject":
    case "ignore":
    case "cancel": {
      const rule = RULES[action as keyof typeof RULES];
      if (rule.who === "receiver" && !isReceiver) return NextResponse.json({ error: "Only the person who received this request can do that." }, { status: 403 });
      if (!(rule.from as readonly string[]).includes(swap.status)) return NextResponse.json(CHANGED, { status: 409 });
      result = await update(service, swap, {
        status: rule.to,
        ...(action !== "cancel" && { responded_at: now }),
        ...(action === "cancel" && { cancel_reason: reason || null, cancelled_by: user.id, cancelled_at: now, paused_at: null, paused_by: null, resume_requested_at: null, restart_requested_by: null, restart_requested_at: null }),
      });
      if (action === "accept") {
        message = { type: "swap_accepted", title: "Swap accepted", body: `${name} accepted your swap request (${label}). You can chat now.`, link: "/messages" };
      } else if (action === "reject") {
        message = { type: "swap_rejected", title: "Swap request declined", body: `${name} declined your swap request.`, link: "/swaps?tab=history" };
      } else if (action === "cancel" && swap.status !== "ignored") {
        const running = swap.status === "accepted";
        message = { type: "swap_cancelled", title: running ? "Swap ended" : "Swap request withdrawn", body: `${name} ${running ? `ended your ${label} swap` : "withdrew their request"}${reason ? `: "${reason}"` : "."}${running ? " You can ask to restart it within 7 days." : ""}`, link: "/swaps?tab=history" };
        if (running) notice = `${first} ended the ${label} swap${reason ? `: "${reason}"` : "."}`;
      }
      break;
    }

    case "pause":
      if (swap.status !== "accepted" || swap.paused_at) return NextResponse.json(CHANGED, { status: 409 });
      result = await update(service, swap, { paused_at: now, paused_by: user.id, resume_requested_at: null }, (query) => query.is("paused_at", null));
      notice = `${first} paused the ${label} swap. Upcoming sessions in it were cancelled.`;
      message = { type: "swap_paused", title: "Swap paused", body: `${name} paused your ${label} swap. You can ask them to carry on from the chat.`, link: "/messages" };
      break;

    case "resume":
      if (swap.status !== "accepted" || !swap.paused_at) return NextResponse.json(CHANGED, { status: 409 });
      if (swap.paused_by && swap.paused_by !== user.id) return NextResponse.json({ error: "Only the person who paused it can resume it. Ask them to carry on." }, { status: 403 });
      result = await update(service, swap, { paused_at: null, paused_by: null, resume_requested_at: null });
      notice = `${first} resumed the ${label} swap.`;
      message = { type: "swap_resumed", title: "Swap resumed", body: `${name} resumed your ${label} swap.`, link: "/messages" };
      break;

    case "ask-resume":
      if (swap.status !== "accepted" || !swap.paused_at || swap.paused_by === user.id) return NextResponse.json(CHANGED, { status: 409 });
      if (swap.resume_requested_at) return NextResponse.json({ success: true });
      result = await update(service, swap, { resume_requested_at: now });
      notice = `${first} asked to carry on with the ${label} swap.`;
      message = { type: "swap_resumed", title: "They want to carry on", body: `${name} asked to resume your ${label} swap.`, link: "/messages" };
      break;

    case "undo-cancel":
      if (!restart.canUndo) {
        return NextResponse.json({ error: "It's too late to undo. Ask to restart the swap instead." }, { status: 409 });
      }
      result = await update(service, swap, { status: "accepted", cancel_reason: null, cancelled_by: null, cancelled_at: null });
      notice = `${first} undid ending the ${label} swap. It's running again.`;
      message = { type: "swap_resumed", title: "Swap back on", body: `${name} undid ending your ${label} swap.`, link: "/messages" };
      break;

    case "restart":
      if (restart.restart === "asked-by-you") return NextResponse.json({ success: true });
      if (restart.restart !== "can-ask") return NextResponse.json({ error: "This swap can't be restarted: it's too late, or the same skills are already running again." }, { status: 409 });
      result = await update(service, swap, { restart_requested_by: user.id, restart_requested_at: now });
      notice = `${first} asked to restart the ${label} swap.`;
      message = { type: "swap_restart", title: "Restart request", body: `${name} wants to restart your ${label} swap, with its plan and sessions.`, link: "/messages" };
      break;

    case "accept-restart":
      if (restart.restart !== "asked-by-them") return NextResponse.json(CHANGED, { status: 409 });
      result = await update(service, swap, { status: "accepted", responded_at: now, cancel_reason: null, cancelled_by: null, cancelled_at: null, restart_requested_by: null, restart_requested_at: null, paused_at: null, paused_by: null, resume_requested_at: null });
      notice = `${first} agreed to restart the ${label} swap. Your plan and past sessions are back.`;
      message = { type: "swap_accepted", title: "Swap restarted", body: `${name} agreed to restart your ${label} swap.`, link: "/messages" };
      break;

    case "decline-restart":
      if (restart.restart !== "asked-by-them") return NextResponse.json(CHANGED, { status: 409 });
      result = await update(service, swap, { restart_requested_by: null, restart_requested_at: null });
      message = { type: "swap_cancelled", title: "Restart declined", body: `${name} would rather not restart the ${label} swap.`, link: "/swaps?tab=history" };
      break;
  }

  if (result.error) {
    if (result.error.code === "23505") return NextResponse.json({ error: "You already have a running swap or request with these same skills. End that one first." }, { status: 409 });
    console.error("Failed to update swap.", result.error);
    return NextResponse.json({ error: "Unable to update this swap." }, { status: 500 });
  }
  if (!result.data) return NextResponse.json(CHANGED, { status: 409 });

  // Keep the shared chat pointing at a running swap, and open it on the first accepted one.
  let chatId: string | null = null;
  if (action === "accept") {
    const existing = await chatForPair(service, swap.sender_id, swap.receiver_id);
    if (existing) {
      chatId = existing.id;
      const others = (await pairSwaps(service, swap.sender_id, swap.receiver_id)).filter((row) => row.status === "accepted" && row.id !== swap.id);
      if (others.length) notice = `${first} accepted another skill swap: ${label}. It has its own plan; switch between swaps above the plan.`;
      else await service.from("chat_conversations").update({ swap_request_id: swap.id }).eq("id", existing.id);
    } else {
      const { data: chat, error: chatError } = await service.from("chat_conversations").insert({ user_a_id: swap.sender_id, user_b_id: swap.receiver_id, swap_request_id: swap.id }).select("id").maybeSingle();
      if (chatError) console.error("Failed to open chat for swap.", chatError);
      chatId = (chat?.id as string | undefined) ?? null;
    }
    after(() => mailSwapAccepted(swap.sender_id, swap.receiver_id, chatId));
  }
  if (action === "cancel" || action === "undo-cancel" || action === "accept-restart") {
    await reanchorChat(service, swap.sender_id, swap.receiver_id, action === "cancel" ? undefined : swap.id);
  }
  if ((action === "cancel" && swap.status === "accepted") || action === "pause") await cancelUpcomingSessions(service, swap.id);

  after(async () => {
    await Promise.all([
      notice ? postPairNotice(service, swap.sender_id, swap.receiver_id, user.id, notice) : null,
      message ? notify([{ userId: otherId, ...message }]) : null,
    ]);
  });

  return NextResponse.json({ success: true });
}

export const PATCH = withHttpMetrics("PATCH", "/api/swaps/[id]", __httpMetrics_PATCH);

import { after, NextResponse } from "next/server";
import * as z from "zod";

import { notify } from "@/shared/notifications/notify";
import { formatWhen, MEETING_LENGTHS, type MeetingStatus } from "@/modules/peer-to-peer/lib/swap-room";
import { displayName, loadRoom, postSystemMessage, refreshProfileStats, roomAccess, type RoomAccess } from "@/modules/peer-to-peer/server/swap-room";
import { mailSessionChanged, mailSessionConfirmed, mailSessionProposed } from "@/modules/peer-to-peer/server/swap-mail";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

type Context = { params: Promise<{ id: string }> };

const NOT_FOUND = { error: "This swap room wasn't found." };
const CLOSED = { error: "This chat is read only, so the plan can't change." };
const MAX_GOALS = 40;
const EARLIEST_MS = 5 * 60 * 1000;
const LATEST_MS = 180 * 24 * 60 * 60 * 1000;

/** The chat's room, for the swap chosen with ?swap= (several skill swaps can share one chat). */
async function access(request: Request, context: Context) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const id = z.uuid().safeParse((await context.params).id);
  const swap = z.uuid().safeParse(new URL(request.url).searchParams.get("swap"));
  const room = id.success ? await roomAccess(id.data, user.id, swap.success ? swap.data : null) : null;
  return room ?? NextResponse.json(NOT_FOUND, { status: 404 });
}

const PAUSED = { error: "This swap is paused. Resume it to book sessions." };

const side = z.enum(["me", "them"]);
const teacherId = (room: RoomAccess, teacher: "me" | "them") => (teacher === "me" ? room.userId : room.otherId);

async function __httpMetrics_GET(request: Request, context: Context) {
  const room = await access(request, context);
  if (room instanceof NextResponse) return room;

  try {
    return NextResponse.json(await loadRoom(room), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load swap room.", error);
    return NextResponse.json({ error: "Unable to load the swap plan." }, { status: 500 });
  }
}

const createSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("goal"), teacher: side, title: z.string().trim().min(1, "Write the goal.").max(120) }),
  z.object({
    kind: z.literal("meeting"),
    teacher: side,
    topic: z.string().trim().min(1, "Say what you'll cover.").max(120),
    startsAt: z.iso.datetime({ offset: true }),
    minutes: z.number().refine((value) => (MEETING_LENGTHS as readonly number[]).includes(value), "Choose a session length."),
    note: z.string().trim().max(500).optional(),
  }),
  z.object({ kind: z.literal("review"), stars: z.number().int().min(1).max(5), body: z.string().trim().max(500).optional() }),
]);

/** Adds a goal, proposes a session, or saves your review. */
async function __httpMetrics_POST(request: Request, context: Context) {
  const room = await access(request, context);
  if (room instanceof NextResponse) return room;

  const body = createSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "Please check the details." }, { status: 400 });

  const input = body.data;
  const { service } = room;

  if (input.kind === "review") {
    const { count } = await service.from("swap_meetings").select("id", { count: "exact", head: true }).eq("swap_request_id", room.swapRequestId).eq("status", "completed");
    if (!count) return NextResponse.json({ error: "You can review after your first completed session." }, { status: 409 });

    const { data: existing } = await service.from("swap_reviews").select("id").eq("swap_request_id", room.swapRequestId).eq("reviewer_id", room.userId).maybeSingle();
    const { error } = await service.from("swap_reviews").upsert(
      { swap_request_id: room.swapRequestId, reviewer_id: room.userId, reviewee_id: room.otherId, stars: input.stars, body: input.body || null, updated_at: new Date().toISOString() },
      { onConflict: "swap_request_id,reviewer_id" },
    );
    if (error) {
      console.error("Failed to save review.", error);
      return NextResponse.json({ error: "Your review couldn't be saved." }, { status: 500 });
    }

    after(async () => {
      await refreshProfileStats(service, [room.otherId]);
      if (!existing) {
        const name = await displayName(service, room.userId);
        await notify([{ userId: room.otherId, type: "review_received", title: "You got a new review", body: `${name} rated your teaching ${input.stars} out of 5.`, link: `/messages?room=${room.conversationId}` }]);
      }
    });

    return NextResponse.json({ success: true });
  }

  if (!room.open) return NextResponse.json(CLOSED, { status: 403 });

  if (input.kind === "goal") {
    const { count } = await service.from("swap_goals").select("id", { count: "exact", head: true }).eq("swap_request_id", room.swapRequestId);
    if ((count ?? 0) >= MAX_GOALS) return NextResponse.json({ error: "This plan has a lot of goals. Remove finished ones first." }, { status: 409 });

    const { error } = await service.from("swap_goals").insert({ swap_request_id: room.swapRequestId, teacher_id: teacherId(room, input.teacher), title: input.title, created_by: room.userId });
    if (error) {
      console.error("Failed to add goal.", error);
      return NextResponse.json({ error: "The goal couldn't be added." }, { status: 500 });
    }
    return NextResponse.json({ success: true }, { status: 201 });
  }

  if (room.paused) return NextResponse.json(PAUSED, { status: 409 });
  const startsAt = new Date(input.startsAt).getTime();
  if (startsAt < Date.now() + EARLIEST_MS - 10 * 60 * 1000 || startsAt > Date.now() + LATEST_MS) {
    return NextResponse.json({ error: "Choose a time in the future, within the next six months." }, { status: 400 });
  }

  const { data: created, error } = await service.from("swap_meetings").insert({
    swap_request_id: room.swapRequestId,
    proposed_by: room.userId,
    teacher_id: teacherId(room, input.teacher),
    topic: input.topic,
    starts_at: new Date(startsAt).toISOString(),
    minutes: input.minutes,
    note: input.note || null,
  }).select("id").single();
  if (error || !created) {
    console.error("Failed to propose session.", error);
    return NextResponse.json({ error: "The session couldn't be proposed." }, { status: 500 });
  }

  after(async () => {
    const name = await displayName(service, room.userId);
    await Promise.all([
      postSystemMessage(room, `${name} proposed a session: ${input.topic}, ${formatWhen(input.startsAt)} for ${input.minutes} minutes.`),
      notify([{ userId: room.otherId, type: "session_proposed", title: "New session proposed", body: `${name} proposed ${input.topic} on ${formatWhen(input.startsAt)}.`, link: `/messages?room=${room.conversationId}` }]),
      mailSessionProposed(created.id),
    ]);
  });

  return NextResponse.json({ success: true }, { status: 201 });
}

const updateSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("goal"), goalId: z.uuid(), done: z.boolean().optional(), remove: z.literal(true).optional() }),
  z.object({ kind: z.literal("meeting"), meetingId: z.uuid(), action: z.enum(["accept", "decline", "cancel", "complete"]) }),
]);

const MEETING_RULES: Record<"accept" | "decline" | "cancel" | "complete", { from: MeetingStatus[]; to: MeetingStatus; who: "other" | "either" }> = {
  accept: { from: ["proposed"], to: "confirmed", who: "other" },
  decline: { from: ["proposed"], to: "declined", who: "other" },
  cancel: { from: ["proposed", "confirmed"], to: "cancelled", who: "either" },
  complete: { from: ["confirmed"], to: "completed", who: "either" },
};

const MEETING_TEXT = { accept: "confirmed", decline: "declined", cancel: "cancelled", complete: "marked as completed" };

/** Ticks off or removes a goal, or answers, cancels or completes a session. */
async function __httpMetrics_PATCH(request: Request, context: Context) {
  const room = await access(request, context);
  if (room instanceof NextResponse) return room;

  const body = updateSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "That change isn't valid." }, { status: 400 });
  if (!room.open) return NextResponse.json(CLOSED, { status: 403 });

  const input = body.data;
  const { service } = room;

  if (input.kind === "goal") {
    const query = input.remove
      ? service.from("swap_goals").delete()
      : service.from("swap_goals").update({ done_at: input.done ? new Date().toISOString() : null });
    const { data, error } = await query.eq("id", input.goalId).eq("swap_request_id", room.swapRequestId).select("id").maybeSingle();
    if (error) {
      console.error("Failed to update goal.", error);
      return NextResponse.json({ error: "The goal couldn't be updated." }, { status: 500 });
    }
    return data ? NextResponse.json({ success: true }) : NextResponse.json({ error: "This goal wasn't found." }, { status: 404 });
  }

  const { data: meeting } = await service
    .from("swap_meetings")
    .select("id, proposed_by, topic, starts_at, status")
    .eq("id", input.meetingId)
    .eq("swap_request_id", room.swapRequestId)
    .maybeSingle();
  if (!meeting) return NextResponse.json({ error: "This session wasn't found." }, { status: 404 });

  const rule = MEETING_RULES[input.action];
  if (rule.who === "other" && meeting.proposed_by === room.userId) return NextResponse.json({ error: "Your partner needs to answer this one." }, { status: 403 });
  if (input.action === "accept" && room.paused) return NextResponse.json(PAUSED, { status: 409 });
  if (!rule.from.includes(meeting.status as MeetingStatus)) return NextResponse.json({ error: "This session has already changed. Refresh to see where it stands." }, { status: 409 });
  if (input.action === "complete" && new Date(meeting.starts_at).getTime() > Date.now()) {
    return NextResponse.json({ error: "You can mark it complete once it has started." }, { status: 409 });
  }

  const now = new Date().toISOString();
  const { data: updated, error } = await service
    .from("swap_meetings")
    .update({ status: rule.to, ...(input.action === "complete" ? { completed_at: now } : { responded_at: now }) })
    .eq("id", meeting.id)
    .eq("status", meeting.status)
    .select("id")
    .maybeSingle();
  if (error || !updated) {
    if (error) console.error("Failed to update session.", error);
    return NextResponse.json({ error: "This session has already changed. Refresh to see where it stands." }, { status: 409 });
  }

  after(async () => {
    const name = await displayName(service, room.userId);
    await Promise.all([
      postSystemMessage(room, `${name} ${MEETING_TEXT[input.action]} the session: ${meeting.topic}, ${formatWhen(meeting.starts_at)}.`),
      input.action !== "complete" &&
        notify([{ userId: room.otherId, type: "session_update", title: `Session ${MEETING_TEXT[input.action]}`, body: `${name} ${MEETING_TEXT[input.action]} ${meeting.topic}.`, link: `/messages?room=${room.conversationId}` }]),
      input.action === "complete" && refreshProfileStats(service, [room.userId, room.otherId]),
      input.action === "accept" && mailSessionConfirmed(meeting.id),
      (input.action === "decline" || input.action === "cancel") && mailSessionChanged(meeting.id, room.userId, input.action === "decline" ? "declined" : "cancelled"),
    ]);
  });

  return NextResponse.json({ success: true });
}

export const GET = withHttpMetrics("GET", "/api/chat/[id]/room", __httpMetrics_GET);
export const POST = withHttpMetrics("POST", "/api/chat/[id]/room", __httpMetrics_POST);
export const PATCH = withHttpMetrics("PATCH", "/api/chat/[id]/room", __httpMetrics_PATCH);

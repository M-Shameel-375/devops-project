import { after, NextResponse } from "next/server";
import * as z from "zod";

import { allowAuthRequest } from "@/shared/auth/rate-limit";
import { mailSwapRequest } from "@/modules/peer-to-peer/server/swap-mail";
import { notify } from "@/shared/notifications/notify";
import { loadSwapBoard } from "@/modules/peer-to-peer/server/swap-requests";
import { excludedPeople, isBlockedBetween, personSkillSets } from "@/modules/peer-to-peer/server/matching";
import { createAdminClient } from "@/lib/supabase/admin";
import { MAX_INTRO_LENGTH, MAX_OPEN_SENT_REQUESTS, MAX_SWAPS_PER_PAIR } from "@/modules/peer-to-peer/lib/swaps";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

const REQUESTS_PER_HOUR = 20;

const sendSchema = z.object({
  receiverId: z.uuid(),
  /** A skill the sender teaches. */
  teachSkillId: z.uuid(),
  /** A skill the receiver teaches, which the sender wants to learn. */
  learnSkillId: z.uuid(),
  message: z.string().trim().max(MAX_INTRO_LENGTH).default(""),
});

async function __httpMetrics_GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  try {
    return NextResponse.json(await loadSwapBoard(user.id), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load swaps.", error);
    return NextResponse.json({ error: "Unable to load your swaps." }, { status: 500 });
  }
}

async function __httpMetrics_POST(request: Request) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = sendSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Choose what you'll teach and what you'll learn." }, { status: 400 });

  const { receiverId, teachSkillId, learnSkillId, message } = body.data;
  if (receiverId === user.id) return NextResponse.json({ error: "You can't send a request to yourself." }, { status: 400 });

  if (!(await allowAuthRequest(`swap-request:${user.id}`, REQUESTS_PER_HOUR, 3600))) {
    return NextResponse.json({ error: "You've sent a lot of requests. Please try again later." }, { status: 429 });
  }

  const service = createAdminClient();

  try {
    const [excluded, blocked, mine, theirs, { count: openSent }, { count: openWithThem }] = await Promise.all([
      excludedPeople(service, user.id),
      isBlockedBetween(service, user.id, receiverId),
      personSkillSets(service, user.id),
      personSkillSets(service, receiverId),
      service.from("swap_requests").select("id", { count: "exact", head: true }).eq("sender_id", user.id).in("status", ["pending", "ignored"]),
      service.from("swap_requests").select("id", { count: "exact", head: true }).or(`and(sender_id.eq.${user.id},receiver_id.eq.${receiverId}),and(sender_id.eq.${receiverId},receiver_id.eq.${user.id})`).in("status", ["pending", "accepted"]),
    ]);

    if (blocked) return NextResponse.json({ error: "You can't send a request to this person." }, { status: 403 });
    if (excluded.has(receiverId)) return NextResponse.json({ error: "This person isn't available." }, { status: 404 });
    if (!mine.sets.teach.has(teachSkillId)) return NextResponse.json({ error: "Choose a skill you teach in one of your live posts." }, { status: 400 });
    if (!theirs.sets.teach.has(learnSkillId)) return NextResponse.json({ error: "They no longer offer that skill." }, { status: 409 });
    if ((openWithThem ?? 0) >= MAX_SWAPS_PER_PAIR) {
      return NextResponse.json({ error: `You can run up to ${MAX_SWAPS_PER_PAIR} skill swaps with the same person. End one to start another.` }, { status: 400 });
    }
    if ((openSent ?? 0) >= MAX_OPEN_SENT_REQUESTS) {
      return NextResponse.json({ error: `You can have up to ${MAX_OPEN_SENT_REQUESTS} requests waiting at once. Cancel one to send another.` }, { status: 400 });
    }

    const { data: created, error } = await service
      .from("swap_requests")
      .insert({
        sender_id: user.id,
        receiver_id: receiverId,
        sender_teach_skill_id: teachSkillId,
        sender_learn_skill_id: learnSkillId,
        intro_message: message || null,
        status: "pending",
      })
      .select("id")
      .single();

    if (error) {
      if (error.code === "23505") return NextResponse.json({ error: "You already have a request or swap for these same skills with this person. Choose different skills to add another swap." }, { status: 409 });
      throw error;
    }

    const { data: profile } = await service.from("profiles").select("display_name, full_name").eq("id", user.id).maybeSingle();
    const name = profile?.display_name || profile?.full_name || "Someone";
    const [{ data: teach }, { data: learn }] = await Promise.all([
      service.from("skills").select("name").eq("id", teachSkillId).maybeSingle(),
      service.from("skills").select("name").eq("id", learnSkillId).maybeSingle(),
    ]);

    await notify([
      {
        userId: receiverId,
        type: "swap_request",
        title: "New swap request",
        body: `${name} wants to learn ${learn?.name ?? "a skill"} from you, and can teach you ${teach?.name ?? "a skill"}.`,
        link: "/swaps",
      },
    ]);
    // The mail goes out after the reply, so sending a request stays quick.
    after(() => mailSwapRequest(receiverId, user.id, teach?.name ?? "a skill", learn?.name ?? "a skill", message || null));

    return NextResponse.json({ id: created.id }, { status: 201 });
  } catch (error) {
    console.error("Failed to send swap request.", error);
    return NextResponse.json({ error: "Unable to send your request." }, { status: 500 });
  }
}

export const GET = withHttpMetrics("GET", "/api/swaps", __httpMetrics_GET);
export const POST = withHttpMetrics("POST", "/api/swaps", __httpMetrics_POST);

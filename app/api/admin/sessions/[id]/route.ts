import { NextResponse } from "next/server";

import { chatForPair } from "@/modules/peer-to-peer/server/swap-tracks";
import * as z from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { LOG_WARNING, writeAdminLog } from "@/modules/admin/server/admin-log";
import { notify } from "@/shared/notifications/notify";
import { withHttpMetrics } from "@/lib/http-metrics";

const bodySchema = z.object({ action: z.literal("cancel"), reason: z.string().trim().min(3).max(500) });

/** Cancels a requested or upcoming session. Both people are told why, in a notification and in their chat. */
async function __httpMetrics_PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await requireAdmin("editor");
  if (actor instanceof NextResponse) return actor;

  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success) return NextResponse.json({ error: "This session wasn't found." }, { status: 404 });
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "A reason is required." }, { status: 400 });

  const service = createAdminClient();
  const { data, error } = await service
    .from("swap_meetings")
    .update({ status: "cancelled", responded_at: new Date().toISOString() })
    .eq("id", parsed.data)
    .in("status", ["proposed", "confirmed"])
    .select("swap_request_id, topic, teacher_id")
    .maybeSingle();
  if (error) {
    console.error("Failed to cancel session.", error.code, error.message);
    return NextResponse.json({ error: "Unable to cancel this session." }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "This session is already finished or cancelled." }, { status: 409 });

  const { data: swap } = await service.from("swap_requests").select("sender_id, receiver_id").eq("id", data.swap_request_id).maybeSingle();
  // The two people's one chat, which every swap between them shares.
  const conversation = swap ? await chatForPair(service, swap.sender_id, swap.receiver_id) : null;

  // A line in their chat, so the plan shows why the session went.
  if (conversation && swap) {
    const { data: line } = await service
      .from("chat_messages")
      .insert({ conversation_id: conversation.id, sender_id: data.teacher_id, message_type: "system", content: `Skill-Verse cancelled the session "${data.topic}". Reason: ${body.data.reason}`, is_ai: false, is_flagged: false })
      .select("created_at")
      .single();
    if (line) await service.from("chat_conversations").update({ last_message_at: line.created_at }).eq("id", conversation.id);
  }

  if (swap) {
    await notify(
      [swap.sender_id as string, swap.receiver_id as string].map((userId) => ({
        userId,
        type: "session_update" as const,
        title: "A session was cancelled by Skill-Verse",
        body: `"${data.topic}" was cancelled. Reason: ${body.data.reason}`,
        link: "/sessions",
      })),
    );
  }

  const logged = await writeAdminLog({ actor, action: "session_cancelled", targetUserId: data.teacher_id, targetLabel: `Session "${data.topic}"`, reason: body.data.reason });
  return NextResponse.json({ success: true, warning: logged ? undefined : LOG_WARNING });
}

export const PATCH = withHttpMetrics("PATCH", "/api/admin/sessions/[id]", __httpMetrics_PATCH);

import { NextResponse } from "next/server";
import * as z from "zod";

import { allowAuthRequest } from "@/shared/auth/rate-limit";
import { conversationFor } from "@/modules/peer-to-peer/server/conversations";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

const REPORTS_PER_HOUR = 5;

const bodySchema = z.object({
  userId: z.uuid(),
  reason: z.enum(["harassment", "spam", "no_show", "inappropriate", "fraud", "other"]),
  description: z.string().trim().max(1000).default(""),
  conversationId: z.uuid().optional(),
  messageId: z.uuid().optional(),
});

/**
 * Files a report for admins. A report about a chat is what lets an admin open that chat;
 * nobody else can read it.
 */
async function __httpMetrics_POST(request: Request) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success || body.data.userId === user.id) return NextResponse.json({ error: "That report isn't valid." }, { status: 400 });

  if (!(await allowAuthRequest(`report:${user.id}`, REPORTS_PER_HOUR, 3600))) {
    return NextResponse.json({ error: "You've sent several reports. Please try again later." }, { status: 429 });
  }

  const service = createAdminClient();
  const { conversationId, messageId } = body.data;

  // A chat report must be about a chat this person is actually in, with the person reported.
  if (conversationId) {
    const conversation = await conversationFor(service, conversationId, user.id);
    if (!conversation || ![conversation.user_a_id, conversation.user_b_id].includes(body.data.userId)) {
      return NextResponse.json({ error: "That conversation wasn't found." }, { status: 404 });
    }

    if (messageId) {
      const { data: message } = await service.from("chat_messages").select("id").eq("id", messageId).eq("conversation_id", conversationId).maybeSingle();
      if (!message) return NextResponse.json({ error: "That message wasn't found." }, { status: 404 });
      await service.from("chat_messages").update({ is_flagged: true }).eq("id", messageId);
    }
  }

  const { error } = await service.from("reports").insert({
    reporter_id: user.id,
    reported_user_id: body.data.userId,
    reason_category: body.data.reason,
    description: body.data.description || null,
    reference_type: conversationId ? "conversation" : "user",
    reference_id: conversationId ?? null,
    content_type: messageId ? "message" : null,
    content_id: messageId ?? null,
    status: "pending",
  });

  if (error) {
    console.error("Failed to file report.", error.code, error.message, error.details);
    // While developing, show the database's reason so it can be fixed.
    const detail = process.env.NODE_ENV === "production" ? "" : ` (${error.code}: ${error.message})`;
    return NextResponse.json({ error: `Your report couldn't be sent.${detail}` }, { status: 500 });
  }

  return NextResponse.json({ success: true }, { status: 201 });
}

export const POST = withHttpMetrics("POST", "/api/reports", __httpMetrics_POST);

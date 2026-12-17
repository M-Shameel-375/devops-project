import { NextResponse } from "next/server";

import { callContext } from "@/modules/peer-to-peer/server/sessions";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAppUser, requireUser } from "@/shared/auth/user-auth";
import { notify } from "@/shared/notifications/notify";
import { withHttpMetrics } from "@/lib/http-metrics";

/** One ring per call this often, so rejoining doesn't flood the partner. */
const RING_GAP_MS = 3 * 60_000;
const CALL_LINE = "📞";

/**
 * Tells the partner you're in the call: a notification with a Join button, and a line in the
 * swap chat. Called by the call screen once you've joined and your partner isn't there yet.
 */
async function __httpMetrics_POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const signedIn = await requireUser();
  if (signedIn instanceof NextResponse) return signedIn;
  const user = await getAppUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const callId = decodeURIComponent((await context.params).id);
  const found = await callContext(callId, user.id);
  if ("error" in found) return NextResponse.json({ error: found.error }, { status: found.status });

  const service = createAdminClient();
  const { conversationId, partner, topic } = found.session;
  const since = new Date(Date.now() - RING_GAP_MS).toISOString();
  const { data: recent } = await service
    .from("chat_messages")
    .select("id")
    .eq("conversation_id", conversationId)
    .eq("message_type", "system")
    .like("content", `${CALL_LINE}%`)
    .gte("created_at", since)
    .limit(1);
  if (recent?.length) return NextResponse.json({ rang: false });

  const first = user.name.split(" ")[0];
  const { data: line } = await service
    .from("chat_messages")
    .insert({ conversation_id: conversationId, sender_id: user.id, message_type: "system", content: `${CALL_LINE} ${first} started a video call`, is_ai: false, is_flagged: false })
    .select("created_at")
    .single();
  if (line) await service.from("chat_conversations").update({ last_message_at: line.created_at }).eq("id", conversationId);

  await notify([
    {
      userId: partner.id,
      type: "call_started",
      title: `${user.name} is calling you`,
      body: found.session.kind === "meeting" ? `Your session "${topic}" has started.` : "Join the video call in your swap.",
      link: `/call/${encodeURIComponent(callId)}`,
    },
  ]);

  return NextResponse.json({ rang: true });
}

export const POST = withHttpMetrics("POST", "/api/calls/[id]/ring", __httpMetrics_POST);

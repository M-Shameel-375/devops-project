import { NextResponse } from "next/server";

import { CONVERSATION_COLUMNS, summarizeConversations, type ConversationRow } from "@/modules/peer-to-peer/server/conversations";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

/** The signed-in user's conversations, most recent first. */
async function __httpMetrics_GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const service = createAdminClient();

  try {
    const { data, error } = await service
      .from("chat_conversations")
      .select(CONVERSATION_COLUMNS)
      .or(`user_a_id.eq.${user.id},user_b_id.eq.${user.id}`)
      .order("last_message_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw error;

    return NextResponse.json(await summarizeConversations(service, (data ?? []) as ConversationRow[], user.id), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load conversations.", error);
    return NextResponse.json({ error: "Unable to load your messages." }, { status: 500 });
  }
}

export const GET = withHttpMetrics("GET", "/api/chat", __httpMetrics_GET);

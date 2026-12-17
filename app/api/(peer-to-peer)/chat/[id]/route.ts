import { NextResponse } from "next/server";
import * as z from "zod";

import { MESSAGE_PAGE_SIZE, type ConversationDetail } from "@/shared/chat/chat";
import { conversationFor, hiddenFor, markReceipts, MESSAGE_COLUMNS, pinnedMessages, summarizeConversations, withExtras, type MessageRow } from "@/modules/peer-to-peer/server/conversations";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

const NOT_FOUND = { error: "This conversation wasn't found." };

/** One conversation with its latest messages. Pass ?before= to load older ones. */
async function __httpMetrics_GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success) return NextResponse.json(NOT_FOUND, { status: 404 });

  const before = z.iso.datetime({ offset: true }).safeParse(new URL(request.url).searchParams.get("before"));
  const service = createAdminClient();
  const conversation = await conversationFor(service, parsed.data, user.id);
  if (!conversation) return NextResponse.json(NOT_FOUND, { status: 404 });

  try {
    let query = service.from("chat_messages").select(MESSAGE_COLUMNS).eq("conversation_id", conversation.id).order("created_at", { ascending: false }).limit(MESSAGE_PAGE_SIZE + 1);
    if (before.success) query = query.lt("created_at", before.data);

    // Older pages only need messages. The first page also brings the summary and pins,
    // and marks messages delivered. Everything runs side by side.
    const older = before.success;
    const [{ data, error }, summaries, pinned] = await Promise.all([
      query,
      older ? Promise.resolve([]) : summarizeConversations(service, [conversation], user.id),
      older ? Promise.resolve([]) : pinnedMessages(service, conversation.id, user.id),
      older ? Promise.resolve() : markReceipts(service, [conversation.id], user.id, false),
    ]);
    if (error) throw error;
    const summary = summaries[0];
    if (!older && !summary) return NextResponse.json(NOT_FOUND, { status: 404 });

    const rows = (data ?? []) as MessageRow[];
    const page = rows.slice(0, MESSAGE_PAGE_SIZE).reverse();
    // Hidden messages and reactions are looked up together, in one round.
    const [hidden, decorated] = await Promise.all([hiddenFor(service, user.id, [...page.map((row) => row.id), ...pinned.map((item) => item.id)]), withExtras(service, page, user.id)]);
    const messages = decorated.filter((item) => !hidden.has(item.id));

    if (older) {
      return NextResponse.json({ messages, hasMore: rows.length > MESSAGE_PAGE_SIZE }, { headers: { "Cache-Control": "no-store" } });
    }

    return NextResponse.json(
      {
        ...summary,
        messages,
        hasMore: rows.length > MESSAGE_PAGE_SIZE,
        pinned: pinned.filter((item) => !hidden.has(item.id)),
      } satisfies ConversationDetail,
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Failed to load conversation.", error);
    return NextResponse.json({ error: "Unable to load this conversation." }, { status: 500 });
  }
}

export const GET = withHttpMetrics("GET", "/api/chat/[id]", __httpMetrics_GET);

import { NextResponse } from "next/server";
import * as z from "zod";

import { requireAdmin } from "@/modules/admin/server/admin-auth";
import type { AdminConversation } from "@/modules/admin/lib/moderation";
import { personOrRemoved, personRefs } from "@/modules/admin/server/moderation";
import { messageCounts } from "@/modules/peer-to-peer/server/chat-list-queries";
import { CONVERSATION_COLUMNS, type ConversationRow } from "@/modules/peer-to-peer/server/conversations";
import { skillNames } from "@/modules/peer-to-peer/server/swap-requests";
import { createAdminClient } from "@/lib/supabase/admin";
import { withHttpMetrics } from "@/lib/http-metrics";

const querySchema = z.object({ state: z.enum(["all", "active", "paused", "reported"]).default("all") });

/**
 * Conversation details for oversight: who, which swap, how active, and any reports.
 * Message text is never included here. It can only be read from a report.
 */
async function __httpMetrics_GET(request: Request) {
  const actor = await requireAdmin("viewer");
  if (actor instanceof NextResponse) return actor;

  const params = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!params.success) return NextResponse.json({ error: "Those filters aren't valid." }, { status: 400 });

  const service = createAdminClient();

  try {
    let query = service.from("chat_conversations").select(CONVERSATION_COLUMNS).order("last_message_at", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }).limit(300);
    if (params.data.state === "paused") query = query.not("locked_at", "is", null);

    const { data, error } = await query;
    if (error) throw error;

    const rows = (data ?? []) as ConversationRow[];
    const ids = rows.map((row) => row.id);
    const swapIds = rows.map((row) => row.swap_request_id).filter(Boolean) as string[];

    const [people, { data: swaps }, { data: reports }, counts] = await Promise.all([
      personRefs(service, rows.flatMap((row) => [row.user_a_id, row.user_b_id])),
      swapIds.length
        ? service.from("swap_requests").select("id, status, sender_id, sender_teach_skill_id, sender_learn_skill_id").in("id", swapIds)
        : Promise.resolve({ data: [] as { id: string; status: string; sender_id: string; sender_teach_skill_id: string; sender_learn_skill_id: string }[] }),
      ids.length
        ? service.from("reports").select("reference_id").eq("reference_type", "conversation").in("reference_id", ids).in("status", ["pending", "reviewing"])
        : Promise.resolve({ data: [] as { reference_id: string }[] }),
      messageCounts(service, ids),
    ]);

    const names = await skillNames(service, (swaps ?? []).flatMap((swap) => [swap.sender_teach_skill_id, swap.sender_learn_skill_id]));

    let result = rows.map((row): AdminConversation => {
      const swap = (swaps ?? []).find((item) => item.id === row.swap_request_id);
      const teach = (personId: string) => (swap ? names.get(swap.sender_id === personId ? swap.sender_teach_skill_id : swap.sender_learn_skill_id) ?? null : null);

      return {
        id: row.id,
        people: [personOrRemoved(people, row.user_a_id), personOrRemoved(people, row.user_b_id)],
        teaches: [teach(row.user_a_id), teach(row.user_b_id)],
        state: row.locked_at ? "paused" : swap?.status === "accepted" ? "active" : "ended",
        lockReason: row.lock_reason,
        lockedAt: row.locked_at,
        messageCount: counts.get(row.id) ?? 0,
        lastMessageAt: row.last_message_at,
        createdAt: row.created_at,
        openReports: (reports ?? []).filter((report) => report.reference_id === row.id).length,
      };
    });

    if (params.data.state === "active") result = result.filter((item) => item.state === "active");
    if (params.data.state === "reported") result = result.filter((item) => item.openReports > 0);

    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load conversations for admin.", error);
    return NextResponse.json({ error: "Unable to load conversations." }, { status: 500 });
  }
}

export const GET = withHttpMetrics("GET", "/api/admin/chats", __httpMetrics_GET);

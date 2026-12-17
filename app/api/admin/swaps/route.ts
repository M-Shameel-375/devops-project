import { NextResponse } from "next/server";
import * as z from "zod";

import type { AdminSwap } from "@/modules/admin/lib/api-types";
import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { skillNames, SWAP_COLUMNS, type SwapRow } from "@/modules/peer-to-peer/server/swap-requests";
import { createAdminClient } from "@/lib/supabase/admin";
import { withHttpMetrics } from "@/lib/http-metrics";

const querySchema = z.object({ status: z.enum(["all", "pending", "accepted", "closed"]).default("all") });


/** Every swap request between members, newest first. */
async function __httpMetrics_GET(request: Request) {
  const actor = await requireAdmin("viewer");
  if (actor instanceof NextResponse) return actor;

  const params = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!params.success) return NextResponse.json({ error: "Those filters aren't valid." }, { status: 400 });

  const service = createAdminClient();
  let query = service.from("swap_requests").select(SWAP_COLUMNS).order("created_at", { ascending: false }).limit(500);

  if (params.data.status === "pending") query = query.in("status", ["pending", "ignored"]);
  if (params.data.status === "accepted") query = query.eq("status", "accepted");
  if (params.data.status === "closed") query = query.in("status", ["rejected", "cancelled"]);

  const { data, error } = await query;
  if (error) {
    console.error("Failed to load swaps for admin.", error);
    return NextResponse.json({ error: "Unable to load swaps." }, { status: 500 });
  }

  const rows = (data ?? []) as SwapRow[];
  const peopleIds = [...new Set(rows.flatMap((row) => [row.sender_id, row.receiver_id, row.cancelled_by].filter(Boolean) as string[]))];
  const [{ data: profiles }, names] = await Promise.all([
    service.from("profiles").select("id, display_name, full_name").in("id", peopleIds),
    skillNames(service, rows.flatMap((row) => [row.sender_teach_skill_id, row.sender_learn_skill_id])),
  ]);
  const nameOf = (id: string | null) => {
    const profile = (profiles ?? []).find((item) => item.id === id);
    return profile?.display_name || profile?.full_name || "Removed account";
  };

  return NextResponse.json(
    rows.map((row): AdminSwap => ({
      id: row.id,
      status: row.status,
      sender: { id: row.sender_id, name: nameOf(row.sender_id) },
      receiver: { id: row.receiver_id, name: nameOf(row.receiver_id) },
      senderTeaches: names.get(row.sender_teach_skill_id) ?? "Unknown skill",
      receiverTeaches: names.get(row.sender_learn_skill_id) ?? "Unknown skill",
      message: row.intro_message ?? "",
      createdAt: row.created_at,
      respondedAt: row.responded_at,
      cancelReason: row.cancel_reason,
      cancelledBy: row.cancelled_by ? nameOf(row.cancelled_by) : null,
    })),
    { headers: { "Cache-Control": "no-store" } },
  );
}

export const GET = withHttpMetrics("GET", "/api/admin/swaps", __httpMetrics_GET);

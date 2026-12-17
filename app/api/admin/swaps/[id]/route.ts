import { NextResponse } from "next/server";
import * as z from "zod";

import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { LOG_WARNING, writeAdminLog } from "@/modules/admin/server/admin-log";
import { notify } from "@/shared/notifications/notify";
import { createAdminClient } from "@/lib/supabase/admin";
import { reanchorChat } from "@/modules/peer-to-peer/server/swap-tracks";
import { withHttpMetrics } from "@/lib/http-metrics";

const bodySchema = z.object({ action: z.literal("cancel"), reason: z.string().trim().min(3).max(500) });

/** Cancels an open request or an active swap. Both people are told why. */
async function __httpMetrics_PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await requireAdmin("editor");
  if (actor instanceof NextResponse) return actor;

  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success) return NextResponse.json({ error: "This swap wasn't found." }, { status: 404 });

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "A reason is required." }, { status: 400 });

  const now = new Date().toISOString();
  const service = createAdminClient();
  const { data, error } = await service
    .from("swap_requests")
    .update({ status: "cancelled", cancel_reason: body.data.reason, cancelled_by: actor.user.id, cancelled_at: now, updated_at: now })
    .eq("id", parsed.data)
    .in("status", ["pending", "ignored", "accepted"])
    .select("sender_id, receiver_id")
    .maybeSingle();

  if (error) {
    console.error("Failed to cancel swap.", error);
    return NextResponse.json({ error: "Unable to cancel this swap." }, { status: 500 });
  }

  if (!data) return NextResponse.json({ error: "This swap is already closed." }, { status: 409 });

  // If they have other skill swaps running, their chat stays open on one of those.
  await reanchorChat(service, data.sender_id, data.receiver_id);

  await notify(
    [data.sender_id, data.receiver_id].map((userId) => ({
      userId,
      type: "swap_cancelled" as const,
      title: "A swap was cancelled by Skill-Verse",
      body: `An admin cancelled this swap. Reason: ${body.data.reason}`,
      link: "/swaps?tab=history",
    })),
  );

  const logged = await writeAdminLog({ actor, action: "swap_cancelled", targetUserId: data.sender_id, targetLabel: "Swap request", reason: body.data.reason });

  return NextResponse.json({ success: true, warning: logged ? undefined : LOG_WARNING });
}

export const PATCH = withHttpMetrics("PATCH", "/api/admin/swaps/[id]", __httpMetrics_PATCH);

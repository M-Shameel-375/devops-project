import { NextResponse } from "next/server";
import * as z from "zod";

import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { LOG_WARNING, writeAdminLog } from "@/modules/admin/server/admin-log";
import { notify } from "@/shared/notifications/notify";
import { createAdminClient } from "@/lib/supabase/admin";
import { withHttpMetrics } from "@/lib/http-metrics";

const bodySchema = z
  .object({ action: z.enum(["lock", "unlock"]), reason: z.string().trim().max(500).optional() })
  .refine((body) => body.action !== "lock" || (body.reason?.length ?? 0) >= 3, { message: "A reason is required to pause a chat." });

/** Pauses a chat so neither person can send, or lets them talk again. Both are told. */
async function __httpMetrics_PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await requireAdmin("editor");
  if (actor instanceof NextResponse) return actor;

  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success) return NextResponse.json({ error: "This conversation wasn't found." }, { status: 404 });

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "That action isn't valid." }, { status: 400 });

  const locking = body.data.action === "lock";
  const service = createAdminClient();
  let query = service
    .from("chat_conversations")
    .update(locking ? { locked_at: new Date().toISOString(), lock_reason: body.data.reason, locked_by: actor.user.id } : { locked_at: null, lock_reason: null, locked_by: null })
    .eq("id", parsed.data);
  query = locking ? query.is("locked_at", null) : query.not("locked_at", "is", null);

  const { data, error } = await query.select("user_a_id, user_b_id").maybeSingle();
  if (error) {
    console.error("Failed to change chat lock.", error);
    return NextResponse.json({ error: "Unable to update this conversation." }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "This conversation has already changed. Refresh to see where it stands." }, { status: 409 });

  await notify(
    [data.user_a_id, data.user_b_id].map((userId) => ({
      userId,
      type: "chat_locked" as const,
      title: locking ? "A chat was paused" : "A chat was resumed",
      body: locking ? `An admin paused one of your chats. Reason: ${body.data.reason}` : "An admin resumed one of your chats. You can message again.",
      link: `/messages?room=${parsed.data}`,
    })),
  );

  const logged = await writeAdminLog({ actor, action: locking ? "chat_locked" : "chat_unlocked", targetUserId: data.user_a_id, targetLabel: "Conversation between two members", reason: body.data.reason ?? null });
  return NextResponse.json({ success: true, warning: logged ? undefined : LOG_WARNING });
}

export const PATCH = withHttpMetrics("PATCH", "/api/admin/chats/[id]", __httpMetrics_PATCH);

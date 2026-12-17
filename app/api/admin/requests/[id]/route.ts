import { NextResponse } from "next/server";
import * as z from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { LOG_WARNING, writeAdminLog } from "@/modules/admin/server/admin-log";
import { notify } from "@/shared/notifications/notify";
import { SUPPORT_STATUS_LABELS } from "@/shared/support/support";
import { withHttpMetrics } from "@/lib/http-metrics";

const bodySchema = z
  .object({
    status: z.enum(["open", "in_progress", "closed"]).optional(),
    reply: z.string().trim().min(2).max(2000).optional(),
  })
  .refine((value) => value.status || value.reply, { message: "Add a reply or choose a status." });

/** Answers a help request and/or changes its status. The member is told either way. */
async function __httpMetrics_PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await requireAdmin("editor");
  if (actor instanceof NextResponse) return actor;

  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success) return NextResponse.json({ error: "This request wasn't found." }, { status: 404 });
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "That change isn't valid." }, { status: 400 });

  const now = new Date().toISOString();
  const { reply, status } = body.data;
  const changes = {
    updated_at: now,
    ...(status && { status }),
    // Answering an open request moves it along, unless a status was chosen too.
    ...(reply && { admin_reply: reply, replied_by: actor.user.id, replied_at: now, ...(!status && { status: "in_progress" }) }),
  };

  const service = createAdminClient();
  const { data, error } = await service.from("support_requests").update(changes).eq("id", parsed.data).select("user_id, subject, status").maybeSingle();
  if (error) {
    console.error("Failed to update help request.", error.code, error.message);
    return NextResponse.json({ error: "The request couldn't be updated." }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "This request wasn't found." }, { status: 404 });

  const label = SUPPORT_STATUS_LABELS[data.status as keyof typeof SUPPORT_STATUS_LABELS] ?? data.status;
  await notify([
    {
      userId: data.user_id,
      type: "support_update",
      title: reply ? "Skill-Verse answered your request" : `Your request is now ${label.toLowerCase()}`,
      body: reply ? reply.slice(0, 180) : `"${data.subject}"`,
      link: "/account/support",
    },
  ]);

  const logged = await writeAdminLog({ actor, action: "request_updated", targetUserId: data.user_id, targetLabel: "Help request", reason: reply ? `Replied, status ${label}` : `Status ${label}` });
  return NextResponse.json({ success: true, warning: logged ? undefined : LOG_WARNING });
}

export const PATCH = withHttpMetrics("PATCH", "/api/admin/requests/[id]", __httpMetrics_PATCH);

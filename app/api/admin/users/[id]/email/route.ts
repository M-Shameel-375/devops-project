import { NextResponse } from "next/server";
import * as z from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { LOG_WARNING, writeAdminLog } from "@/modules/admin/server/admin-log";
import { allowAuthRequest } from "@/shared/auth/rate-limit";
import { mailFromTeam } from "@/shared/email/account-mail";
import { withHttpMetrics } from "@/lib/http-metrics";

const bodySchema = z.object({
  subject: z.string().trim().min(3).max(120),
  message: z.string().trim().min(10).max(3000),
});

/** An admin writes to one member. Sent from the team address and recorded in the audit log. */
async function __httpMetrics_POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await requireAdmin("editor");
  if (actor instanceof NextResponse) return actor;

  const id = z.uuid().safeParse((await context.params).id);
  if (!id.success) return NextResponse.json({ error: "User account was not found." }, { status: 404 });

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Add a subject and a message." }, { status: 400 });

  if (!(await allowAuthRequest(`admin-email:${actor.user.id}`, 30, 3600))) {
    return NextResponse.json({ error: "That's a lot of emails in an hour. Please wait a little." }, { status: 429 });
  }

  const { data: target } = await createAdminClient().auth.admin.getUserById(id.data);
  if (!target.user?.email) return NextResponse.json({ error: "This account has no email address." }, { status: 404 });

  const sent = await mailFromTeam(id.data, body.data.subject, body.data.message);
  if (!sent) return NextResponse.json({ error: "The email couldn't be sent. Check the email settings and try again." }, { status: 502 });

  const logged = await writeAdminLog({ actor, action: "email_sent", targetUserId: id.data, targetLabel: target.user.email, reason: body.data.subject });
  return NextResponse.json({ success: true, warning: logged ? undefined : LOG_WARNING });
}

export const POST = withHttpMetrics("POST", "/api/admin/users/[id]/email", __httpMetrics_POST);

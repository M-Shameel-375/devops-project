import { NextResponse } from "next/server";
import * as z from "zod";

import { endUserSessions, refuseUserAction, requireAdmin } from "@/modules/admin/server/admin-auth";
import { LOG_WARNING, writeAdminLog } from "@/modules/admin/server/admin-log";
import { createAdminClient } from "@/lib/supabase/admin";
import { withHttpMetrics } from "@/lib/http-metrics";

const bodySchema = z.object({
    userId: z.uuid(),
    reason: z.string().trim().max(500).optional(),
});

async function __httpMetrics_POST(request: Request) {
    const actor = await requireAdmin("editor");
    if (actor instanceof NextResponse) return actor;

    const body = bodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return NextResponse.json({ error: "A user ID is required." }, { status: 400 });

    const refusal = await refuseUserAction(actor, body.data.userId);
    if (refusal) return refusal;

    if (!(await endUserSessions(body.data.userId))) {
        return NextResponse.json({ error: "Unable to end this user's sessions." }, { status: 500 });
    }

    const { data: target } = await createAdminClient().auth.admin.getUserById(body.data.userId);
    const logged = await writeAdminLog({
        actor,
        action: "sessions_ended",
        targetUserId: body.data.userId,
        targetLabel: target.user?.email,
        reason: body.data.reason || null,
    });

    return NextResponse.json({ success: true, warning: logged ? undefined : LOG_WARNING });
}

export const POST = withHttpMetrics("POST", "/api/admin/users/reset-sessions", __httpMetrics_POST);

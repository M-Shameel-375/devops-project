import { after, NextResponse } from "next/server";
import * as z from "zod";

import { endUserSessions, refuseUserAction, requireAdmin } from "@/modules/admin/server/admin-auth";
import { LOG_WARNING, writeAdminLog } from "@/modules/admin/server/admin-log";
import { createAdminClient } from "@/lib/supabase/admin";
import { mailAccountStatus } from "@/shared/email/account-mail";
import { withHttpMetrics } from "@/lib/http-metrics";

const bodySchema = z.object({
    userId: z.uuid(),
    status: z.enum(["Active", "Suspended"]),
    reason: z.string().trim().min(3).max(500),
    /** Tell them by email. On unless the admin turns it off. */
    email: z.boolean().default(true),
});

async function __httpMetrics_PATCH(request: Request) {
    const actor = await requireAdmin("editor");
    if (actor instanceof NextResponse) return actor;

    const body = bodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) {
        return NextResponse.json({ error: "A user, a status and a reason are required." }, { status: 400 });
    }

    const { userId, status, reason, email } = body.data;
    const refusal = await refuseUserAction(actor, userId);
    if (refusal) return refusal;

    const service = createAdminClient();
    const isBanned = status === "Suspended";

    const { data: target, error: authError } = await service.auth.admin.updateUserById(userId, {
        ban_duration: isBanned ? "876000h" : "none",
    });
    if (authError) {
        console.error("Failed to update Supabase Auth user status.", authError);
        return NextResponse.json({ error: "Unable to update the account." }, { status: 500 });
    }

    const [{ error: profileError }, { error: accountError }] = await Promise.all([
        service.from("profiles").update({ is_banned: isBanned }).eq("id", userId),
        service.from("user_auth_management").update({ account_status: isBanned ? "suspended" : "active" }).eq("user_id", userId),
    ]);
    if (profileError || accountError) {
        console.error("Failed to update account status.", profileError ?? accountError);
        return NextResponse.json({ error: "The sign-in ban changed, but the account record didn't update. Please try again." }, { status: 500 });
    }

    if (isBanned) {
        const ended = await endUserSessions(userId);
        if (!ended) {
            return NextResponse.json({ error: "The account was suspended, but their active sessions couldn't be ended. Please use End all sessions." }, { status: 500 });
        }
    }

    const logged = await writeAdminLog({
        actor,
        action: isBanned ? "user_suspended" : "user_reinstated",
        targetUserId: userId,
        targetLabel: target.user?.email,
        reason,
    });

    // The reason stays in the audit log; the member gets a plain notice from the team.
    if (email) after(() => mailAccountStatus(userId, isBanned));

    return NextResponse.json({ success: true, warning: logged ? undefined : LOG_WARNING });
}

export const PATCH = withHttpMetrics("PATCH", "/api/admin/users/status", __httpMetrics_PATCH);

import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import * as z from "zod";

import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { writeAdminLog } from "@/modules/admin/server/admin-log";
import { allowAuthRequest } from "@/shared/auth/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { passwordSchema } from "@/shared/auth/schemas";
import { withHttpMetrics } from "@/lib/http-metrics";

const bodySchema = z.object({ currentPassword: z.string().min(1), newPassword: passwordSchema });

async function __httpMetrics_POST(request: Request) {
    const actor = await requireAdmin("viewer");
    if (actor instanceof NextResponse) return actor;

    if (!(await allowAuthRequest(`admin-password:${actor.user.id}`, 5, 300))) {
        return NextResponse.json({ error: "Too many attempts. Please wait a few minutes and try again." }, { status: 429 });
    }

    const body = bodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) {
        return NextResponse.json({ error: "Enter your current password and a stronger new password." }, { status: 400 });
    }

    if (body.data.currentPassword === body.data.newPassword) {
        return NextResponse.json({ error: "Your new password must be different from your current one." }, { status: 400 });
    }

    // A separate client checks the current password without touching this session.
    const checker = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error: checkError } = await checker.auth.signInWithPassword({
        email: actor.user.email ?? "",
        password: body.data.currentPassword,
    });
    if (checkError) return NextResponse.json({ error: "Your current password is incorrect." }, { status: 400 });

    const { error } = await createAdminClient().auth.admin.updateUserById(actor.user.id, {
        password: body.data.newPassword,
    });
    if (error) {
        console.error("Failed to change administrator password.", error);
        return NextResponse.json({ error: "Unable to change your password." }, { status: 500 });
    }

    await writeAdminLog({
        actor,
        action: "admin_password_changed",
        targetUserId: actor.user.id,
        targetLabel: actor.user.email,
    });

    return NextResponse.json({ success: true });
}

export const POST = withHttpMetrics("POST", "/api/admin/account/password", __httpMetrics_POST);

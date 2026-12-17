import { NextResponse } from "next/server";
import * as z from "zod";

import { getAdminProfile, requireAdmin } from "@/modules/admin/server/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { withHttpMetrics } from "@/lib/http-metrics";

const updateSchema = z.object({
    name: z.string().trim().min(2).max(60),
    username: z.string().trim().regex(/^[A-Za-z0-9._]{3,30}$/),
    bio: z.string().trim().max(500),
});

const UPLOAD_HOST = /^https:\/\/([a-z0-9-]+\.ufs\.sh|utfs\.io)\//i;
const avatarSchema = z.object({ avatarUrl: z.string().url().regex(UPLOAD_HOST).nullable() });

async function __httpMetrics_GET() {
    const profile = await getAdminProfile();
    if (!profile) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });

    return NextResponse.json(profile, { headers: { "Cache-Control": "no-store" } });
}

/** Sets the photo from a finished upload, or removes it with null. */
async function __httpMetrics_PUT(request: Request) {
    const actor = await requireAdmin("viewer");
    if (actor instanceof NextResponse) return actor;

    const body = avatarSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return NextResponse.json({ error: "That photo couldn't be used." }, { status: 400 });

    const service = createAdminClient();
    const { error } = await service.from("profiles").update({ avatar_url: body.data.avatarUrl }).eq("id", actor.user.id);
    if (error) {
        console.error("Failed to update administrator photo.", error);
        return NextResponse.json({ error: "Unable to save your photo." }, { status: 500 });
    }

    await service.auth.admin.updateUserById(actor.user.id, { user_metadata: { avatar_url: body.data.avatarUrl } });

    return NextResponse.json({ success: true });
}

async function __httpMetrics_PATCH(request: Request) {
    const actor = await requireAdmin("viewer");
    if (actor instanceof NextResponse) return actor;

    const body = updateSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) {
        return NextResponse.json({ error: "Enter a name, and a username of 3 to 30 letters, numbers, dots or underscores." }, { status: 400 });
    }

    const service = createAdminClient();
    const { error } = await service
        .from("profiles")
        .update({ display_name: body.data.name, username: body.data.username, bio: body.data.bio || null })
        .eq("id", actor.user.id);

    if (error) {
        if (error.code === "23505") return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
        console.error("Failed to update administrator profile.", error);
        return NextResponse.json({ error: "Unable to save your profile." }, { status: 500 });
    }

    await service.auth.admin.updateUserById(actor.user.id, {
        user_metadata: { display_name: body.data.name, username: body.data.username },
    });

    return NextResponse.json({ success: true });
}

export const GET = withHttpMetrics("GET", "/api/admin/profile", __httpMetrics_GET);
export const PUT = withHttpMetrics("PUT", "/api/admin/profile", __httpMetrics_PUT);
export const PATCH = withHttpMetrics("PATCH", "/api/admin/profile", __httpMetrics_PATCH);

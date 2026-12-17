import { NextResponse } from "next/server";
import * as z from "zod";

import { ADMIN_ACCESS_KEY, accessForUser, isRootEmail, requireAdmin } from "@/modules/admin/server/admin-auth";
import { LOG_WARNING, writeAdminLog } from "@/modules/admin/server/admin-log";
import { createAdminClient } from "@/lib/supabase/admin";
import { withHttpMetrics } from "@/lib/http-metrics";

const accessSchema = z.enum(["editor", "viewer"]);
const addSchema = z.object({ email: z.email(), access: accessSchema });
const changeSchema = z.object({ userId: z.uuid(), access: accessSchema });
const removeSchema = z.object({ userId: z.uuid(), reason: z.string().trim().min(3).max(500) });

async function listAuthUsers() {
    const { data, error } = await createAdminClient().auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (error) throw error;
    return data.users;
}

/** Loads a non-root administrator, or returns the error response to send back. */
async function loadManagedAdmin(userId: string) {
    const service = createAdminClient();
    const { data: target, error } = await service.auth.admin.getUserById(userId);

    if (error || !target.user) {
        return NextResponse.json({ error: "Administrator account was not found." }, { status: 404 });
    }

    if (isRootEmail(target.user.email)) {
        return NextResponse.json({ error: "The root administrator is protected and cannot be changed." }, { status: 400 });
    }

    const { data: profile } = await service.from("profiles").select("role").eq("id", userId).maybeSingle();

    if (profile?.role !== "admin") {
        return NextResponse.json({ error: "This user is not an administrator." }, { status: 404 });
    }

    return target.user;
}

async function __httpMetrics_GET() {
    const actor = await requireAdmin("viewer");
    if (actor instanceof NextResponse) return actor;

    const [{ data: profiles, error: profilesError }, authUsers] = await Promise.all([
        createAdminClient().from("profiles").select("id, display_name, username, avatar_url, role"),
        listAuthUsers(),
    ]);
    if (profilesError) {
        console.error("Failed to load administrator profiles.", profilesError);
        return NextResponse.json({ error: "Unable to load administrators." }, { status: 500 });
    }

    const authById = new Map(authUsers.map((user) => [user.id, user]));
    return NextResponse.json(profiles
        .filter((profile) => profile.role === "admin")
        .map((profile) => {
            const authUser = authById.get(profile.id);
            const name = profile.display_name || authUser?.user_metadata?.full_name || authUser?.user_metadata?.name || profile.username || authUser?.email || "Administrator";
            return {
                id: profile.id,
                name,
                email: authUser?.email ?? "",
                avatarUrl: profile.avatar_url ?? authUser?.user_metadata?.avatar_url ?? null,
                initials: name.split(/\s+/).map((part: string) => part[0] ?? "").join("").slice(0, 2).toUpperCase(),
                isRoot: isRootEmail(authUser?.email),
                access: authUser ? accessForUser(authUser) : "viewer",
            };
        }));
}

async function __httpMetrics_POST(request: Request) {
    const actor = await requireAdmin("root");
    if (actor instanceof NextResponse) return actor;

    const body = addSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return NextResponse.json({ error: "An account email and access level are required." }, { status: 400 });

    const service = createAdminClient();
    const email = body.data.email.toLowerCase();
    const authUsers = await listAuthUsers();
    const target = authUsers.find((user) => user.email?.toLowerCase() === email);
    if (!target) return NextResponse.json({ error: "No user was found with that email." }, { status: 404 });
    if (!target.email_confirmed_at) {
        return NextResponse.json({ error: "Only users with a verified email can become administrators." }, { status: 400 });
    }

    const { data: targetProfile, error: targetProfileError } = await service
        .from("profiles")
        .select("role")
        .eq("id", target.id)
        .single();
    if (targetProfileError || !targetProfile) {
        return NextResponse.json({ error: "The selected user profile could not be found." }, { status: 404 });
    }
    if (targetProfile.role === "admin") {
        return NextResponse.json({ error: "This user is already an administrator." }, { status: 409 });
    }

    // Set the level first, so the account is never an admin without a chosen level.
    const { error: accessError } = await service.auth.admin.updateUserById(target.id, {
        app_metadata: { [ADMIN_ACCESS_KEY]: body.data.access },
    });
    if (accessError) {
        console.error("Failed to set administrator access.", accessError);
        return NextResponse.json({ error: "Unable to add administrator." }, { status: 500 });
    }

    const { error } = await service.from("profiles").update({ role: "admin" }).eq("id", target.id);
    if (error) {
        console.error("Failed to promote user to administrator.", error);
        await service.auth.admin.updateUserById(target.id, { app_metadata: { [ADMIN_ACCESS_KEY]: null } });
        return NextResponse.json({ error: "Unable to add administrator." }, { status: 500 });
    }

    const logged = await writeAdminLog({
        actor,
        action: "admin_added",
        targetUserId: target.id,
        targetLabel: target.email,
        reason: `Access level: ${body.data.access}`,
    });

    return NextResponse.json({ success: true, warning: logged ? undefined : LOG_WARNING });
}

async function __httpMetrics_PATCH(request: Request) {
    const actor = await requireAdmin("root");
    if (actor instanceof NextResponse) return actor;

    const body = changeSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return NextResponse.json({ error: "An administrator and access level are required." }, { status: 400 });

    const target = await loadManagedAdmin(body.data.userId);
    if (target instanceof NextResponse) return target;

    const { error } = await createAdminClient().auth.admin.updateUserById(target.id, {
        app_metadata: { [ADMIN_ACCESS_KEY]: body.data.access },
    });
    if (error) {
        console.error("Failed to change administrator access.", error);
        return NextResponse.json({ error: "Unable to change administrator access." }, { status: 500 });
    }

    const logged = await writeAdminLog({
        actor,
        action: "admin_access_changed",
        targetUserId: target.id,
        targetLabel: target.email,
        reason: `New access level: ${body.data.access}`,
    });

    return NextResponse.json({ success: true, warning: logged ? undefined : LOG_WARNING });
}

async function __httpMetrics_DELETE(request: Request) {
    const actor = await requireAdmin("root");
    if (actor instanceof NextResponse) return actor;

    const body = removeSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return NextResponse.json({ error: "An administrator and a reason are required." }, { status: 400 });

    const target = await loadManagedAdmin(body.data.userId);
    if (target instanceof NextResponse) return target;

    const service = createAdminClient();
    const { error } = await service.from("profiles").update({ role: "user" }).eq("id", target.id);
    if (error) {
        console.error("Failed to remove administrator.", error);
        return NextResponse.json({ error: "Unable to remove administrator access." }, { status: 500 });
    }

    const { error: accessError } = await service.auth.admin.updateUserById(target.id, {
        app_metadata: { [ADMIN_ACCESS_KEY]: null },
    });
    if (accessError) console.error("Failed to clear administrator access.", accessError);

    const logged = await writeAdminLog({
        actor,
        action: "admin_removed",
        targetUserId: target.id,
        targetLabel: target.email,
        reason: body.data.reason,
    });

    return NextResponse.json({ success: true, warning: logged ? undefined : LOG_WARNING });
}

export const GET = withHttpMetrics("GET", "/api/admin/administrators", __httpMetrics_GET);
export const POST = withHttpMetrics("POST", "/api/admin/administrators", __httpMetrics_POST);
export const PATCH = withHttpMetrics("PATCH", "/api/admin/administrators", __httpMetrics_PATCH);
export const DELETE = withHttpMetrics("DELETE", "/api/admin/administrators", __httpMetrics_DELETE);

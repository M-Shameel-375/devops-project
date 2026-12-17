import { NextResponse } from "next/server";
import * as z from "zod";

import { initialsFor, isRootEmail, refuseUserAction, requireAdmin } from "@/modules/admin/server/admin-auth";
import { getAuditRows, LOG_WARNING, writeAdminLog } from "@/modules/admin/server/admin-log";
import { createAdminClient } from "@/lib/supabase/admin";
import { withHttpMetrics } from "@/lib/http-metrics";

async function deleteRows(table: string, column: string, ids: string[]) {
    if (!ids.length) return;
    const { error } = await createAdminClient().from(table).delete().in(column, ids);
    if (error) throw error;
}

const bodySchema = z.object({ reason: z.string().trim().min(3).max(500) });

async function __httpMetrics_GET(_request: Request, context: { params: Promise<{ id: string }> }) {
    const actor = await requireAdmin("viewer");
    if (actor instanceof NextResponse) return actor;

    const parsedId = z.uuid().safeParse((await context.params).id);
    if (!parsedId.success) return NextResponse.json({ error: "A valid user ID is required." }, { status: 400 });
    const id = parsedId.data;

    const service = createAdminClient();
    const { data: auth, error: authError } = await service.auth.admin.getUserById(id);
    if (authError || !auth.user) return NextResponse.json({ error: "This user was not found." }, { status: 404 });

    const [{ data: profile }, { data: skills, error: skillsError }, { count: offers }, { count: sessions }] = await Promise.all([
        service.from("profiles").select("display_name, username, bio, avatar_url, role, trust_score, is_banned").eq("id", id).maybeSingle(),
        service.from("user_skills").select("type, skills(name)").eq("user_id", id).is("archived_at", null),
        service.from("user_skills").select("id", { count: "exact", head: true }).eq("user_id", id).is("archived_at", null),
        service.from("swap_requests").select("id", { count: "exact", head: true }).eq("status", "accepted").or(`sender_id.eq.${id},receiver_id.eq.${id}`),
    ]);
    if (skillsError) console.error("Failed to load user skills.", skillsError.message);

    const user = auth.user;
    const name = profile?.display_name || user.user_metadata?.full_name || user.user_metadata?.name || "Unnamed user";
    const skillNames = (type: string) => ((skills ?? []) as unknown as { type: string; skills: { name: string } | null }[])
        .filter((row) => row.type === type && row.skills)
        .map((row) => row.skills!.name);

    return NextResponse.json({
        id,
        name,
        email: user.email ?? "",
        username: profile?.username ?? null,
        bio: profile?.bio ?? null,
        initials: initialsFor(name),
        avatarUrl: profile?.avatar_url ?? user.user_metadata?.avatar_url ?? null,
        role: profile?.role === "admin" ? "Admin" : "User",
        isRoot: isRootEmail(user.email),
        status: profile?.is_banned ? "Suspended" : "Active",
        verified: Boolean(user.email_confirmed_at),
        providers: user.app_metadata?.providers ?? [],
        profileComplete: user.user_metadata?.profile_completed === true,
        trust: Number(profile?.trust_score ?? 0),
        joinedAt: user.created_at,
        lastSignInAt: user.last_sign_in_at ?? null,
        skills: { teach: skillNames("teach"), learn: skillNames("learn") },
        counts: { offers: offers ?? 0, sessions: sessions ?? 0 },
        history: await getAuditRows({ limit: 30, targetUserId: id }).catch(() => []),
    }, { headers: { "Cache-Control": "no-store" } });
}

async function __httpMetrics_DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
    const actor = await requireAdmin("editor");
    if (actor instanceof NextResponse) return actor;

    const { id: rawId } = await context.params;
    const parsedId = z.uuid().safeParse(rawId);
    if (!parsedId.success) return NextResponse.json({ error: "A valid user ID is required." }, { status: 400 });
    const id = parsedId.data;

    const body = bodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return NextResponse.json({ error: "A reason is required." }, { status: 400 });

    const refusal = await refuseUserAction(actor, id);
    if (refusal) return refusal;

    const serviceClient = createAdminClient();
    const { data: target } = await serviceClient.auth.admin.getUserById(id);

    try {
        const { data: sessions, error: sessionsError } = await serviceClient
            .from("swap_sessions")
            .select("id, request_id")
            .or(`user_a_id.eq.${id},user_b_id.eq.${id}`);
        if (sessionsError) throw sessionsError;

        const sessionIds = sessions.map((session) => session.id);
        const requestIds = sessions.map((session) => session.request_id);
        const { data: conversations, error: conversationsError } = await serviceClient
            .from("chat_conversations")
            .select("id")
            .in("session_id", sessionIds);
        if (conversationsError) throw conversationsError;
        await deleteRows("chat_messages", "conversation_id", conversations.map((conversation) => conversation.id));
        await deleteRows("ratings", "session_id", sessionIds);
        await deleteRows("chat_conversations", "session_id", sessionIds);
        const { data: ownChats, error: ownChatsError } = await serviceClient
            .from("chat_conversations")
            .select("id")
            .or(`user_a_id.eq.${id},user_b_id.eq.${id}`);
        if (ownChatsError) throw ownChatsError;
        await deleteRows("chat_messages", "conversation_id", ownChats.map((chat) => chat.id));
        await deleteRows("chat_conversations", "id", ownChats.map((chat) => chat.id));
        await deleteRows("swap_sessions", "id", sessionIds);
        await deleteRows("swap_requests", "id", requestIds);
        await deleteRows("swap_requests", "sender_id", [id]);
        await deleteRows("swap_requests", "receiver_id", [id]);
        await deleteRows("chat_messages", "sender_id", [id]);
        await deleteRows("chat_messages", "ai_requested_by", [id]);
        await deleteRows("user_skills", "user_id", [id]);
        await deleteRows("swap_offers", "user_id", [id]);
        await deleteRows("notifications", "user_id", [id]);
        await deleteRows("blocks", "blocker_id", [id]);
        await deleteRows("blocks", "blocked_user_id", [id]);
        await deleteRows("reports", "reporter_id", [id]);
        await deleteRows("reports", "reported_user_id", [id]);
        await deleteRows("reports", "admin_id", [id]);

        const { error: profileError } = await serviceClient.from("profiles").delete().eq("id", id);
        if (profileError) throw profileError;

        const { error: authError } = await serviceClient.auth.admin.deleteUser(id);
        if (authError) throw authError;
    } catch (error) {
        console.error("Failed to remove user data.", error);
        return NextResponse.json({ error: "Unable to remove the user and linked records." }, { status: 500 });
    }

    // The account is gone, so its email is kept as a label and the log row stays.
    const logged = await writeAdminLog({
        actor,
        action: "user_deleted",
        targetLabel: target.user?.email,
        reason: body.data.reason,
    });

    return NextResponse.json({ success: true, warning: logged ? undefined : LOG_WARNING });
}

export const GET = withHttpMetrics("GET", "/api/admin/users/[id]", __httpMetrics_GET);
export const DELETE = withHttpMetrics("DELETE", "/api/admin/users/[id]", __httpMetrics_DELETE);

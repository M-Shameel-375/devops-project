import { NextResponse } from "next/server";
import * as z from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

const NOTIFICATION_LIMIT = 20;
const markSchema = z.object({ id: z.uuid().optional() });

async function __httpMetrics_GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { data, error } = await createAdminClient()
    .from("notifications")
    .select("id, title, body, link, is_read, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(NOTIFICATION_LIMIT);

  if (error) {
    console.error("Failed to load notifications.", error);
    return NextResponse.json({ error: "Unable to load notifications." }, { status: 500 });
  }

  return NextResponse.json(
    data.map((row) => ({
      id: row.id,
      title: row.title,
      body: row.body,
      // Only links inside this site are followed.
      link: row.link?.startsWith("/") && !row.link.startsWith("//") ? row.link : null,
      read: row.is_read,
      createdAt: row.created_at,
    })),
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** Marks one notification as read, or all of them when no ID is given. */
async function __httpMetrics_PATCH(request: Request) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = markSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "A valid notification is required." }, { status: 400 });

  let query = createAdminClient()
    .from("notifications")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .eq("is_read", false);

  if (body.data.id) query = query.eq("id", body.data.id);

  const { error } = await query;
  if (error) {
    console.error("Failed to update notifications.", error);
    return NextResponse.json({ error: "Unable to update notifications." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

export const GET = withHttpMetrics("GET", "/api/me/notifications", __httpMetrics_GET);
export const PATCH = withHttpMetrics("PATCH", "/api/me/notifications", __httpMetrics_PATCH);

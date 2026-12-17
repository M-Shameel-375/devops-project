import { NextResponse } from "next/server";
import * as z from "zod";

import { createClient } from "@/lib/supabase/server";
import { describeUserAgent, type SignedInDevice } from "@/shared/account/devices";
import { recordActivity } from "@/shared/activity/user-activity";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

interface SessionRow {
  id: string;
  created_at: string;
  updated_at: string | null;
  user_agent: string | null;
  ip: string | null;
}

/** Runs as you, so the database only ever shows or removes your own sessions. */
async function asUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { supabase, currentId: typeof data?.claims?.session_id === "string" ? data.claims.session_id : null };
}

async function __httpMetrics_GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { supabase, currentId } = await asUser();
  const { data, error } = await supabase.rpc("list_my_sessions");
  if (error) {
    console.error("Failed to list sessions.", error.message);
    return NextResponse.json({ error: "Your devices couldn't be loaded." }, { status: 500 });
  }

  const devices: SignedInDevice[] = ((data ?? []) as SessionRow[]).map((row) => ({
    id: row.id,
    ...describeUserAgent(row.user_agent),
    ip: row.ip,
    signedInAt: row.created_at,
    lastActiveAt: row.updated_at,
    current: row.id === currentId,
  }));
  // This device first, then the most recently used.
  devices.sort((a, b) => Number(b.current) - Number(a.current) || (b.lastActiveAt ?? "").localeCompare(a.lastActiveAt ?? ""));
  return NextResponse.json(devices, { headers: { "Cache-Control": "no-store" } });
}

/** Signs out one other device. */
async function __httpMetrics_DELETE(request: Request) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = z.object({ id: z.uuid() }).safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "That device wasn't found." }, { status: 400 });

  const { supabase, currentId } = await asUser();
  if (body.data.id === currentId) return NextResponse.json({ error: "To sign out here, use Sign out in your account menu." }, { status: 400 });

  const { data, error } = await supabase.rpc("revoke_my_session", { p_session_id: body.data.id });
  if (error) return NextResponse.json({ error: "That device couldn't be signed out." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "That device was already signed out." }, { status: 404 });

  await recordActivity(user.id, "Security", "Signed out a device", "Ended a session on another device.");
  return NextResponse.json({ success: true });
}

export const GET = withHttpMetrics("GET", "/api/me/sessions", __httpMetrics_GET);
export const DELETE = withHttpMetrics("DELETE", "/api/me/sessions", __httpMetrics_DELETE);

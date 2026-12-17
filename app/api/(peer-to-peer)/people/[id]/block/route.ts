import { NextResponse } from "next/server";
import * as z from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

type Context = { params: Promise<{ id: string }> };

async function target(context: Context, userId: string) {
  const parsed = z.uuid().safeParse((await context.params).id);
  return parsed.success && parsed.data !== userId ? parsed.data : null;
}

/** Blocks a member: no requests, matches or messages either way. They aren't told. */
async function __httpMetrics_POST(_request: Request, context: Context) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const id = await target(context, user.id);
  if (!id) return NextResponse.json({ error: "This person wasn't found." }, { status: 404 });

  const { error } = await createAdminClient().from("blocks").insert({ blocker_id: user.id, blocked_user_id: id, blocked_id: id });
  if (error && error.code !== "23505") {
    console.error("Failed to block member.", error);
    return NextResponse.json({ error: "Unable to block this person." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

async function __httpMetrics_DELETE(_request: Request, context: Context) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const id = await target(context, user.id);
  if (!id) return NextResponse.json({ error: "This person wasn't found." }, { status: 404 });

  const { error } = await createAdminClient().from("blocks").delete().eq("blocker_id", user.id).eq("blocked_user_id", id);
  if (error) {
    console.error("Failed to unblock member.", error);
    return NextResponse.json({ error: "Unable to unblock this person." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

export const POST = withHttpMetrics("POST", "/api/people/[id]/block", __httpMetrics_POST);
export const DELETE = withHttpMetrics("DELETE", "/api/people/[id]/block", __httpMetrics_DELETE);

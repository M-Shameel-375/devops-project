import { NextResponse } from "next/server";
import * as z from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { allowAuthRequest } from "@/shared/auth/rate-limit";
import { requireUser } from "@/shared/auth/user-auth";
import { SUPPORT_COLUMNS, SUPPORT_KINDS, toSupportRequest, type SupportRow } from "@/shared/support/support";
import { withHttpMetrics } from "@/lib/http-metrics";

const REQUESTS_PER_HOUR = 5;
const KINDS = SUPPORT_KINDS.map((kind) => kind.value) as [string, ...string[]];

const bodySchema = z.object({
  kind: z.enum(KINDS),
  subject: z.string().trim().min(3, "Add a short subject.").max(120),
  message: z.string().trim().min(10, "Tell us a little more, at least 10 characters.").max(2000),
});

/** Your own help requests, newest first, with any answer from the team. */
async function __httpMetrics_GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { data, error } = await createAdminClient().from("support_requests").select(SUPPORT_COLUMNS).eq("user_id", user.id).order("created_at", { ascending: false }).limit(50);
  if (error) {
    console.error("Failed to load help requests.", error.code, error.message);
    return NextResponse.json({ error: "Your requests couldn't be loaded." }, { status: 500 });
  }
  return NextResponse.json(((data ?? []) as SupportRow[]).map(toSupportRequest), { headers: { "Cache-Control": "no-store" } });
}

/** Sends a new help request to the Skill-Verse admins. */
async function __httpMetrics_POST(request: Request) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "That request isn't valid." }, { status: 400 });

  if (!(await allowAuthRequest(`support:${user.id}`, REQUESTS_PER_HOUR, 3600))) {
    return NextResponse.json({ error: "You've sent several requests. Please wait for an answer, or try again later." }, { status: 429 });
  }

  const { data, error } = await createAdminClient()
    .from("support_requests")
    .insert({ user_id: user.id, kind: body.data.kind, subject: body.data.subject, message: body.data.message })
    .select(SUPPORT_COLUMNS)
    .single();
  if (error) {
    console.error("Failed to save help request.", error.code, error.message);
    return NextResponse.json({ error: "Your request couldn't be sent. Please try again." }, { status: 500 });
  }
  return NextResponse.json(toSupportRequest(data as SupportRow), { status: 201 });
}

export const GET = withHttpMetrics("GET", "/api/me/support", __httpMetrics_GET);
export const POST = withHttpMetrics("POST", "/api/me/support", __httpMetrics_POST);

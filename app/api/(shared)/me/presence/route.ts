import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

/** Marks the user as active now, for the online status shown in matching. */
async function __httpMetrics_POST() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { error } = await createAdminClient().from("profiles").update({ last_seen_at: new Date().toISOString() }).eq("id", user.id);
  if (error) console.error("Failed to update presence.", error);

  return new NextResponse(null, { status: 204 });
}

export const POST = withHttpMetrics("POST", "/api/me/presence", __httpMetrics_POST);

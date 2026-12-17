import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

/**
 * Marks the welcome steps as seen, whether they were finished or skipped.
 * How complete the profile is gets worked out from the profile itself, not from this flag.
 */
async function __httpMetrics_POST() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { error } = await createAdminClient().from("profiles").update({ onboarding_completed: true }).eq("id", user.id);
  if (error) {
    console.error("Failed to finish onboarding.", error);
    return NextResponse.json({ error: "Unable to save that. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}

export const POST = withHttpMetrics("POST", "/api/me/onboarding", __httpMetrics_POST);

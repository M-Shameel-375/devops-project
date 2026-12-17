import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";
import { preferencesSchema, type PreferencesInput } from "@/shared/account/schemas";
import { withHttpMetrics } from "@/lib/http-metrics";

async function __httpMetrics_GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { data, error } = await createAdminClient()
    .from("user_preferences")
    .select("profile_visibility, show_online_status, email_notifications, inapp_notifications, timezone")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Failed to load preferences.", error);
    return NextResponse.json({ error: "Unable to load your preferences." }, { status: 500 });
  }

  return NextResponse.json(
    {
      profileVisibility: data?.profile_visibility === "private" ? "private" : "public",
      showOnlineStatus: data?.show_online_status ?? true,
      emailNotifications: data?.email_notifications ?? true,
      inappNotifications: data?.inapp_notifications ?? true,
      timezone: data?.timezone ?? "UTC",
    } satisfies PreferencesInput,
    { headers: { "Cache-Control": "no-store" } },
  );
}

async function __httpMetrics_PATCH(request: Request) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = preferencesSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: body.error.issues[0]?.message ?? "Please check your choices." }, { status: 400 });
  }

  const { error } = await createAdminClient().from("user_preferences").upsert({
    user_id: user.id,
    profile_visibility: body.data.profileVisibility,
    show_online_status: body.data.showOnlineStatus,
    email_notifications: body.data.emailNotifications,
    inapp_notifications: body.data.inappNotifications,
    timezone: body.data.timezone,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    console.error("Failed to save preferences.", error);
    return NextResponse.json({ error: "Unable to save your preferences." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

export const GET = withHttpMetrics("GET", "/api/me/preferences", __httpMetrics_GET);
export const PATCH = withHttpMetrics("PATCH", "/api/me/preferences", __httpMetrics_PATCH);

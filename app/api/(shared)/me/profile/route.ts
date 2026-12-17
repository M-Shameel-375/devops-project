import { NextResponse } from "next/server";
import * as z from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { recordActivity } from "@/shared/activity/user-activity";
import { requireUser } from "@/shared/auth/user-auth";
import { refreshTrust } from "@/shared/trust/trust-score";
import { profileSchema } from "@/shared/account/schemas";
import { nextUsernameChange, USERNAME_CHANGE_DAYS } from "@/shared/account/username";
import { withHttpMetrics } from "@/lib/http-metrics";

const UPLOAD_HOST = /^https:\/\/([a-z0-9-]+\.ufs\.sh|utfs\.io)\//i;
const avatarSchema = z.object({ avatarUrl: z.string().url().regex(UPLOAD_HOST).nullable() });

async function __httpMetrics_PATCH(request: Request) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = profileSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: body.error.issues[0]?.message ?? "Please check your details." }, { status: 400 });
  }

  const { name, username, headline, location, bio } = body.data;
  const service = createAdminClient();

  // A new username is allowed once a week, so profile links stay stable.
  const { data: current } = await service.from("profiles").select("username, last_username_change").eq("id", user.id).maybeSingle();
  const renaming = current?.username !== username;
  const waitUntil = renaming ? nextUsernameChange(current?.last_username_change ?? null) : null;
  if (waitUntil) {
    const when = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" }).format(waitUntil);
    return NextResponse.json({ error: `You can change your username once every ${USERNAME_CHANGE_DAYS} days. Next change: ${when}.` }, { status: 409 });
  }

  const { error } = await service
    .from("profiles")
    .update({
      display_name: name,
      username,
      headline: headline || null,
      location: location || null,
      bio: bio || null,
      ...(renaming && { last_username_change: new Date().toISOString() }),
    })
    .eq("id", user.id);

  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
    console.error("Failed to update profile.", error);
    return NextResponse.json({ error: "Unable to save your profile." }, { status: 500 });
  }

  await service.auth.admin.updateUserById(user.id, {
    user_metadata: { display_name: name, username, profile_completed: true },
  });
  await Promise.all([recordActivity(user.id, "Account", "Updated profile", "Updated profile details."), refreshTrust(service, user.id, "profile")]);

  return NextResponse.json({ success: true });
}

/** Sets the photo from a finished upload, or removes it with null. */
async function __httpMetrics_PUT(request: Request) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = avatarSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "That photo couldn't be used." }, { status: 400 });

  const service = createAdminClient();
  const { error } = await service.from("profiles").update({ avatar_url: body.data.avatarUrl }).eq("id", user.id);

  if (error) {
    console.error("Failed to update photo.", error);
    return NextResponse.json({ error: "Unable to save your photo." }, { status: 500 });
  }

  await service.auth.admin.updateUserById(user.id, { user_metadata: { avatar_url: body.data.avatarUrl } });
  await recordActivity(user.id, "Account", "Updated profile photo", body.data.avatarUrl ? "Added a profile photo." : "Removed the profile photo.");

  return NextResponse.json({ success: true });
}

export const PATCH = withHttpMetrics("PATCH", "/api/me/profile", __httpMetrics_PATCH);
export const PUT = withHttpMetrics("PUT", "/api/me/profile", __httpMetrics_PUT);

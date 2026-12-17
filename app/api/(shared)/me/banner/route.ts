import { NextResponse } from "next/server";
import * as z from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { isOwnBannerUrl } from "@/shared/account/portfolio";
import { allowInMemory } from "@/shared/auth/rate-limit";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

const TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
const MAX_BYTES = 4 * 1024 * 1024;
const ticketSchema = z.object({ contentType: z.enum(["image/png", "image/jpeg", "image/webp"], "Choose a PNG, JPG or WebP image."), size: z.number().int().positive().max(MAX_BYTES, "Banners can be up to 4 MB.") });
const saveSchema = z.object({ bannerUrl: z.string().url().nullable() });

/** A one-time link to upload a banner into your own folder. */
async function __httpMetrics_POST(request: Request) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = ticketSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "That image can't be used." }, { status: 400 });
  if (!allowInMemory(`banner-upload:${user.id}`, 10, 60)) return NextResponse.json({ error: "Too many uploads. Please wait a moment." }, { status: 429 });

  const path = `${user.id}/banner-${crypto.randomUUID()}.${TYPES[body.data.contentType]}`;
  const bucket = createAdminClient().storage.from("profile-media");
  const { data, error } = await bucket.createSignedUploadUrl(path);
  if (error || !data) return NextResponse.json({ error: "The banner couldn't be prepared for upload." }, { status: 500 });
  return NextResponse.json({ uploadUrl: data.signedUrl, publicUrl: bucket.getPublicUrl(path).data.publicUrl }, { headers: { "Cache-Control": "no-store" } });
}

/** Sets an uploaded banner, or removes it with null. */
async function __httpMetrics_PUT(request: Request) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = saveSchema.safeParse(await request.json().catch(() => null));
  if (!body.success || (body.data.bannerUrl && !isOwnBannerUrl(body.data.bannerUrl, user.id))) {
    return NextResponse.json({ error: "That banner can't be used." }, { status: 400 });
  }

  const { error } = await createAdminClient().from("profiles").update({ banner_url: body.data.bannerUrl }).eq("id", user.id);
  if (error) return NextResponse.json({ error: "Unable to save your banner." }, { status: 500 });
  return NextResponse.json({ success: true });
}

export const POST = withHttpMetrics("POST", "/api/me/banner", __httpMetrics_POST);
export const PUT = withHttpMetrics("PUT", "/api/me/banner", __httpMetrics_PUT);

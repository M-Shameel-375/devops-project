import { NextResponse } from "next/server";
import * as z from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { roomAccess } from "@/modules/peer-to-peer/server/swap-room";
import { allowAuthRequest } from "@/shared/auth/rate-limit";
import { requireUser } from "@/shared/auth/user-auth";
import { CHAT_IMAGE_TYPES, MAX_CHAT_IMAGE_BYTES } from "@/shared/chat/chat";
import { withHttpMetrics } from "@/lib/http-metrics";

const UPLOADS_PER_MINUTE = 20;
const EXTENSIONS: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };

const bodySchema = z.object({
  contentType: z.string().refine((type) => CHAT_IMAGE_TYPES.includes(type), "Choose a PNG, JPG, WebP or GIF image."),
  size: z.number().int().positive().max(MAX_CHAT_IMAGE_BYTES, "Images can be up to 5 MB."),
});

/**
 * A one-time link to upload one photo into this chat's folder.
 * Only the two people in an open swap chat get one.
 */
async function __httpMetrics_POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const id = z.uuid().safeParse((await context.params).id);
  const room = id.success ? await roomAccess(id.data, user.id) : null;
  if (!room) return NextResponse.json({ error: "This conversation wasn't found." }, { status: 404 });
  if (!room.open) return NextResponse.json({ error: "This chat is read only." }, { status: 403 });

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "That photo can't be sent." }, { status: 400 });

  if (!(await allowAuthRequest(`chat-upload:${user.id}`, UPLOADS_PER_MINUTE, 60))) {
    return NextResponse.json({ error: "You're sending photos too quickly. Please wait a moment." }, { status: 429 });
  }

  const path = `${room.conversationId}/${crypto.randomUUID()}.${EXTENSIONS[body.data.contentType]}`;
  const bucket = createAdminClient().storage.from("chat-media");
  const { data, error } = await bucket.createSignedUploadUrl(path);
  if (error || !data) {
    console.error("Failed to create a chat upload link.", error?.message);
    return NextResponse.json({ error: "The photo couldn't be prepared for sending." }, { status: 500 });
  }

  return NextResponse.json({ uploadUrl: data.signedUrl, publicUrl: bucket.getPublicUrl(path).data.publicUrl }, { headers: { "Cache-Control": "no-store" } });
}

export const POST = withHttpMetrics("POST", "/api/chat/[id]/upload", __httpMetrics_POST);

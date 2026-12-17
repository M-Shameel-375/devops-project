import { NextResponse } from "next/server";
import * as z from "zod";

import { conversationFor, markReceipts } from "@/modules/peer-to-peer/server/conversations";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

const bodySchema = z.object({ read: z.boolean() });

/** Records that this person received, or read, the other person's messages. */
async function __httpMetrics_POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const parsed = z.uuid().safeParse((await context.params).id);
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !body.success) return NextResponse.json({ error: "That request isn't valid." }, { status: 400 });

  const service = createAdminClient();
  const conversation = await conversationFor(service, parsed.data, user.id);
  if (!conversation) return NextResponse.json({ error: "This conversation wasn't found." }, { status: 404 });

  await markReceipts(service, [conversation.id], user.id, body.data.read);
  return new NextResponse(null, { status: 204 });
}

export const POST = withHttpMetrics("POST", "/api/chat/[id]/receipts", __httpMetrics_POST);

import { NextResponse } from "next/server";
import * as z from "zod";

import { allowInMemory } from "@/shared/auth/rate-limit";
import { CHAT_STATE_TEXT, MAX_PINNED, MAX_SELECTED, REACTIONS, type ChatState, type MessageRow } from "@/shared/chat/chat";
import { chatStates, conversationFor, hiddenFor, MESSAGE_COLUMNS, withExtras } from "@/modules/peer-to-peer/server/conversations";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

const NOT_FOUND = { error: "This conversation wasn't found." };
const ACTIONS_PER_MINUTE = 60;
const STARRED_SHOWN = 200;

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("react"), messageId: z.uuid(), emoji: z.enum(REACTIONS).nullable() }),
  z.object({ action: z.literal("pin"), messageId: z.uuid(), pinned: z.boolean() }),
  z.object({ action: z.literal("star"), ids: z.array(z.uuid()).min(1).max(MAX_SELECTED), starred: z.boolean() }),
]);

async function load(params: Promise<{ id: string }>) {
  const user = await requireUser();
  if (user instanceof NextResponse) return { failure: user };
  const parsed = z.uuid().safeParse((await params).id);
  if (!parsed.success) return { failure: NextResponse.json(NOT_FOUND, { status: 404 }) };
  const service = createAdminClient();
  const conversation = await conversationFor(service, parsed.data, user.id);
  if (!conversation) return { failure: NextResponse.json(NOT_FOUND, { status: 404 }) };
  return { user, service, conversation };
}

/** Your starred messages in this chat, newest first. */
async function __httpMetrics_GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const loaded = await load(context.params);
  if (loaded.failure) return loaded.failure;
  const { user, service, conversation } = loaded;

  const { data: stars, error } = await service.from("chat_message_stars").select("message_id").eq("user_id", user.id).order("created_at", { ascending: false }).limit(STARRED_SHOWN);
  if (error) return NextResponse.json({ error: "Unable to load starred messages." }, { status: 500 });

  const ids = (stars ?? []).map((row) => row.message_id as string);
  if (ids.length === 0) return NextResponse.json([], { headers: { "Cache-Control": "no-store" } });

  const [{ data }, hidden] = await Promise.all([
    service.from("chat_messages").select(MESSAGE_COLUMNS).eq("conversation_id", conversation.id).in("id", ids).is("deleted_at", null).order("created_at", { ascending: false }),
    hiddenFor(service, user.id, ids),
  ]);
  const rows = ((data ?? []) as MessageRow[]).filter((row) => !hidden.has(row.id));
  return NextResponse.json(await withExtras(service, rows, user.id), { headers: { "Cache-Control": "no-store" } });
}

/** React to, pin or star messages. Reactions and pins need an open chat; stars are private and always allowed. */
async function __httpMetrics_POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const loaded = await load(context.params);
  if (loaded.failure) return loaded.failure;
  const { user, service, conversation } = loaded;

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "That action isn't valid." }, { status: 400 });
  const input = body.data;

  if (!allowInMemory(`chat-actions:${user.id}`, ACTIONS_PER_MINUTE, 60)) {
    return NextResponse.json({ error: "Too many changes at once. Please wait a moment." }, { status: 429 });
  }

  const ids = input.action === "star" ? input.ids : [input.messageId];
  const { data: found } = await service.from("chat_messages").select(MESSAGE_COLUMNS).eq("conversation_id", conversation.id).in("id", ids).is("deleted_at", null).neq("message_type", "system");
  const rows = (found ?? []) as MessageRow[];
  if (rows.length === 0) return NextResponse.json({ error: "That message isn't available any more." }, { status: 404 });

  if (input.action === "star") {
    const valid = rows.map((row) => row.id);
    const { error } = input.starred
      ? await service.from("chat_message_stars").upsert(valid.map((messageId) => ({ user_id: user.id, message_id: messageId })), { onConflict: "user_id,message_id", ignoreDuplicates: true })
      : await service.from("chat_message_stars").delete().eq("user_id", user.id).in("message_id", valid);
    if (error) return NextResponse.json({ error: "Unable to update your stars." }, { status: 500 });
    return NextResponse.json({ ids: valid, starred: input.starred });
  }

  const state = (await chatStates(service, [conversation], user.id)).get(conversation.id) as ChatState;
  if (state !== "open") return NextResponse.json({ error: CHAT_STATE_TEXT[state as Exclude<ChatState, "open">] }, { status: 403 });

  if (input.action === "react") {
    const { error } = input.emoji
      ? await service.from("chat_message_reactions").upsert({ message_id: input.messageId, user_id: user.id, emoji: input.emoji, created_at: new Date().toISOString() }, { onConflict: "message_id,user_id" })
      : await service.from("chat_message_reactions").delete().eq("message_id", input.messageId).eq("user_id", user.id);
    if (error) return NextResponse.json({ error: "Your reaction couldn't be saved." }, { status: 500 });
  } else {
    const { error } = await service
      .from("chat_messages")
      .update(input.pinned ? { pinned_at: new Date().toISOString(), pinned_by: user.id } : { pinned_at: null, pinned_by: null })
      .eq("id", input.messageId)
      .eq("conversation_id", conversation.id);
    if (error) return NextResponse.json({ error: "The pin couldn't be saved." }, { status: 500 });

    // Only the newest pins stay. The oldest one comes off when there are too many.
    if (input.pinned) {
      const { data: pinned } = await service.from("chat_messages").select("id").eq("conversation_id", conversation.id).not("pinned_at", "is", null).order("pinned_at", { ascending: false });
      const extra = (pinned ?? []).slice(MAX_PINNED).map((row) => row.id as string);
      if (extra.length) await service.from("chat_messages").update({ pinned_at: null, pinned_by: null }).in("id", extra);
    }
  }

  const { data: fresh } = await service.from("chat_messages").select(MESSAGE_COLUMNS).eq("id", input.messageId).maybeSingle();
  const [message] = await withExtras(service, fresh ? [fresh as MessageRow] : [], user.id);
  return NextResponse.json(message ?? null);
}

export const GET = withHttpMetrics("GET", "/api/chat/[id]/message-actions", __httpMetrics_GET);
export const POST = withHttpMetrics("POST", "/api/chat/[id]/message-actions", __httpMetrics_POST);

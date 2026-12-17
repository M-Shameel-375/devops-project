import { after, NextResponse } from "next/server";
import * as z from "zod";

import { allowInMemory } from "@/shared/auth/rate-limit";
import { CHAT_STATE_TEXT, DELETE_FOR_EVERYONE_MS, EDIT_WINDOW_MS, MAX_MESSAGE_LENGTH, MAX_SELECTED, toChatMessage, UPLOAD_URL, type MessageRow } from "@/shared/chat/chat";
import { conversationFor, MESSAGE_COLUMNS } from "@/modules/peer-to-peer/server/conversations";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

const MESSAGES_PER_MINUTE = 40;

const bodySchema = z
  .object({
    // Made by the sender's browser, so the message keeps one id from the moment it's typed.
    id: z.uuid(),
    type: z.enum(["text", "code", "image"]),
    content: z.string().max(MAX_MESSAGE_LENGTH).default(""),
    mediaUrl: z.string().url().regex(UPLOAD_URL).optional(),
    replyToId: z.uuid().optional(),
  })
  .refine((body) => (body.type === "image" ? Boolean(body.mediaUrl) : body.content.trim().length > 0), { message: "The message is empty." });

/**
 * Sends a message. Only the two people in an open swap can send.
 * Everything that isn't needed for the answer runs after the reply.
 */
async function __httpMetrics_POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const [user, params, raw] = await Promise.all([requireUser(), context.params, request.json().catch(() => null)]);
  if (user instanceof NextResponse) return user;

  const conversationId = z.uuid().safeParse(params.id);
  if (!conversationId.success) return NextResponse.json({ error: "This conversation wasn't found." }, { status: 404 });

  const body = bodySchema.safeParse(raw);
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "The message isn't valid." }, { status: 400 });

  // A quick in-memory limit keeps a database write off every message.
  if (!allowInMemory(`chat:${user.id}`, MESSAGES_PER_MINUTE, 60)) {
    return NextResponse.json({ error: "You're sending messages too quickly. Please wait a moment." }, { status: 429 });
  }

  const service = createAdminClient();
  const { data: conversation } = await service
    .from("chat_conversations")
    .select("id, user_a_id, user_b_id, locked_at, swap_requests(status)")
    .eq("id", conversationId.data)
    .or(`user_a_id.eq.${user.id},user_b_id.eq.${user.id}`)
    .maybeSingle();

  if (!conversation) return NextResponse.json({ error: "This conversation wasn't found." }, { status: 404 });

  const other = conversation.user_a_id === user.id ? conversation.user_b_id : conversation.user_a_id;
  const swap = conversation.swap_requests as unknown as { status: string } | null;
  const { data: blocks } = await service
    .from("blocks")
    .select("blocker_id")
    .or(`and(blocker_id.eq.${user.id},blocked_user_id.eq.${other}),and(blocker_id.eq.${other},blocked_user_id.eq.${user.id})`)
    .limit(2);

  const state = blocks?.some((row) => row.blocker_id === user.id) ? "blocked_by_you"
    : blocks?.length ? "blocked_you"
      : conversation.locked_at ? "locked"
        : swap?.status !== "accepted" ? "ended"
          : null;
  if (state) return NextResponse.json({ error: CHAT_STATE_TEXT[state] }, { status: 403 });

  const { data, error } = await service
    .from("chat_messages")
    .insert({
      id: body.data.id,
      conversation_id: conversation.id,
      sender_id: user.id,
      message_type: body.data.type,
      content: body.data.type === "code" ? body.data.content : body.data.content.trim(),
      media_url: body.data.mediaUrl ?? null,
      reply_to_id: body.data.replyToId ?? null,
      is_ai: false,
      is_flagged: false,
    })
    .select(MESSAGE_COLUMNS)
    .single();

  if (error) {
    // A retry of a message that already reached the server.
    if (error.code === "23505") {
      const { data: existing } = await service.from("chat_messages").select(MESSAGE_COLUMNS).eq("id", body.data.id).eq("sender_id", user.id).maybeSingle();
      if (existing) return NextResponse.json(toChatMessage(existing as MessageRow, user.id));
    }

    console.error("Failed to send message.", error);
    return NextResponse.json({ error: "Your message couldn't be sent." }, { status: 500 });
  }

  const row = data as MessageRow;
  after(async () => {
    await service.from("chat_conversations").update({ last_message_at: row.created_at }).eq("id", conversation.id);
  });

  return NextResponse.json(toChatMessage(row, user.id), { status: 201 });
}

const editSchema = z.object({ id: z.uuid(), content: z.string().trim().min(1, "The message is empty.").max(MAX_MESSAGE_LENGTH) });

/** Edits one of your own text messages, for a short while after sending it. */
async function __httpMetrics_PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const [user, params, raw] = await Promise.all([requireUser(), context.params, request.json().catch(() => null)]);
  if (user instanceof NextResponse) return user;

  const conversationId = z.uuid().safeParse(params.id);
  const body = editSchema.safeParse(raw);
  if (!conversationId.success || !body.success) return NextResponse.json({ error: body.error?.issues[0]?.message ?? "That edit isn't valid." }, { status: 400 });

  const service = createAdminClient();
  const { data, error } = await service
    .from("chat_messages")
    .update({ content: body.data.content, edited_at: new Date().toISOString() })
    .eq("id", body.data.id)
    .eq("conversation_id", conversationId.data)
    .eq("sender_id", user.id)
    .eq("message_type", "text")
    .is("deleted_at", null)
    .gt("created_at", new Date(Date.now() - EDIT_WINDOW_MS).toISOString())
    .select(MESSAGE_COLUMNS)
    .maybeSingle();

  if (error) {
    console.error("Failed to edit message.", error);
    return NextResponse.json({ error: "Unable to edit this message." }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "Messages can only be edited for 15 minutes after sending." }, { status: 409 });

  return NextResponse.json(toChatMessage(data as MessageRow, user.id));
}

const deleteSchema = z.object({ ids: z.array(z.uuid()).min(1).max(MAX_SELECTED), scope: z.enum(["me", "everyone"]) });

/**
 * Deletes messages. "everyone" removes your own recent messages for both people.
 * "me" hides any messages in this chat from your view only.
 */
async function __httpMetrics_DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const [user, params, raw] = await Promise.all([requireUser(), context.params, request.json().catch(() => null)]);
  if (user instanceof NextResponse) return user;

  const conversationId = z.uuid().safeParse(params.id);
  const body = deleteSchema.safeParse(raw);
  if (!conversationId.success || !body.success) return NextResponse.json({ error: "Choose messages to delete." }, { status: 400 });

  const service = createAdminClient();
  const conversation = await conversationFor(service, conversationId.data, user.id);
  if (!conversation) return NextResponse.json({ error: "This conversation wasn't found." }, { status: 404 });

  const ids = [...new Set(body.data.ids)];

  if (body.data.scope === "everyone") {
    const { data, error } = await service
      .from("chat_messages")
      .update({ deleted_at: new Date().toISOString(), content: "", media_url: null, edited_at: null, pinned_at: null, pinned_by: null })
      .in("id", ids)
      .eq("conversation_id", conversation.id)
      .eq("sender_id", user.id)
      .neq("message_type", "system")
      .is("deleted_at", null)
      .gt("created_at", new Date(Date.now() - DELETE_FOR_EVERYONE_MS).toISOString())
      .select("id");

    if (error) {
      console.error("Failed to delete messages.", error);
      return NextResponse.json({ error: "Unable to delete these messages." }, { status: 500 });
    }
    return NextResponse.json({ deleted: (data ?? []).map((row) => row.id), scope: "everyone" });
  }

  const { data: inChat } = await service.from("chat_messages").select("id").in("id", ids).eq("conversation_id", conversation.id);
  const valid = (inChat ?? []).map((row) => row.id as string);
  if (valid.length) {
    const { error } = await service.from("chat_message_hides").upsert(valid.map((messageId) => ({ user_id: user.id, message_id: messageId })), { onConflict: "user_id,message_id", ignoreDuplicates: true });
    if (error) {
      console.error("Failed to hide messages.", error);
      return NextResponse.json({ error: "Unable to delete these messages." }, { status: 500 });
    }
  }
  return NextResponse.json({ deleted: valid, scope: "me" });
}

export const POST = withHttpMetrics("POST", "/api/chat/[id]/messages", __httpMetrics_POST);
export const PATCH = withHttpMetrics("PATCH", "/api/chat/[id]/messages", __httpMetrics_PATCH);
export const DELETE = withHttpMetrics("DELETE", "/api/chat/[id]/messages", __httpMetrics_DELETE);

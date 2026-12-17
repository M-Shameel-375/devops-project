import { NextResponse } from "next/server";
import * as z from "zod";

import { requireUser } from "@/shared/auth/user-auth";
import { aiChatContext, postChatMessage } from "@/modules/peer-to-peer/server/ai-chat";
import { CHAT_STATE_TEXT, toChatMessage } from "@/shared/chat/chat";
import { withHttpMetrics } from "@/lib/http-metrics";

type Params = { params: Promise<{ id: string; itemId: string }> };

async function parse(context: Params) {
  const params = await context.params;
  const id = z.uuid().safeParse(params.id);
  const itemId = z.uuid().safeParse(params.itemId);
  return id.success && itemId.success ? { id: id.data, itemId: itemId.data } : null;
}

/** Shares one of your private AI answers in the chat, so your partner sees it too. */
async function __httpMetrics_POST(_request: Request, context: Params) {
  const [user, ids] = await Promise.all([requireUser(), parse(context)]);
  if (user instanceof NextResponse) return user;
  if (!ids) return NextResponse.json({ error: "That answer wasn't found." }, { status: 404 });

  const chat = await aiChatContext(ids.id, user.id);
  if (chat instanceof NextResponse) return chat;
  const { service, state } = chat;
  if (state !== "open") return NextResponse.json({ error: CHAT_STATE_TEXT[state] }, { status: 403 });

  const { data: exchange } = await service.from("chat_ai_messages").select("id, question, answer, shared_message_id").eq("id", ids.itemId).eq("conversation_id", ids.id).eq("owner_id", user.id).maybeSingle();
  if (!exchange) return NextResponse.json({ error: "That answer wasn't found." }, { status: 404 });
  if (exchange.shared_message_id) return NextResponse.json({ error: "You've already shared this answer." }, { status: 409 });

  const message = await postChatMessage(service, ids.id, user.id, { content: exchange.answer, isAi: true, aiPrompt: exchange.question });
  if (!message) return NextResponse.json({ error: "The answer couldn't be shared. Please try again." }, { status: 500 });

  await service.from("chat_ai_messages").update({ shared_message_id: message.id }).eq("id", exchange.id);
  return NextResponse.json({ message: toChatMessage(message, user.id) }, { status: 201 });
}

/** Deletes one of your private AI answers, or notes you made (?kind=note). */
async function __httpMetrics_DELETE(request: Request, context: Params) {
  const [user, ids] = await Promise.all([requireUser(), parse(context)]);
  if (user instanceof NextResponse) return user;
  if (!ids) return NextResponse.json({ error: "That item wasn't found." }, { status: 404 });

  const chat = await aiChatContext(ids.id, user.id);
  if (chat instanceof NextResponse) return chat;

  const table = new URL(request.url).searchParams.get("kind") === "note" ? "chat_ai_notes" : "chat_ai_messages";
  const { data, error } = await chat.service.from(table).delete().eq("id", ids.itemId).eq("conversation_id", ids.id).eq("owner_id", user.id).select("id");

  if (error) {
    console.error("Unable to delete AI item.", error.message);
    return NextResponse.json({ error: "Unable to delete this." }, { status: 500 });
  }
  if (!data?.length) return NextResponse.json({ error: "Only the person who made this can delete it." }, { status: 404 });
  return NextResponse.json({ deleted: ids.itemId });
}

export const POST = withHttpMetrics("POST", "/api/chat/[id]/ai/[itemId]", __httpMetrics_POST);
export const DELETE = withHttpMetrics("DELETE", "/api/chat/[id]/ai/[itemId]", __httpMetrics_DELETE);

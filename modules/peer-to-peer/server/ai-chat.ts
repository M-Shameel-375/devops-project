import { after, NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { loadTracks } from "./swap-tracks";
import { conversationFor, MESSAGE_COLUMNS, summarizeConversations, type ConversationRow } from "@/modules/peer-to-peer/server/conversations";
import type { SwapContext } from "@/shared/ai/ai-server";
import type { AiExchange, AiNote } from "@/shared/ai/ai";
import type { ChatState, MessageRow } from "@/shared/chat/chat";

type Service = ReturnType<typeof createAdminClient>;

export interface AiChatContext {
  service: Service;
  conversation: ConversationRow;
  state: ChatState;
  swap: SwapContext;
  partnerId: string;
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

/** Loads the chat for one of its two people, with the names and skills the AI needs. */
export async function aiChatContext(conversationId: string, userId: string): Promise<AiChatContext | NextResponse> {
  const service = createAdminClient();
  const conversation = await conversationFor(service, conversationId, userId);
  if (!conversation) return NextResponse.json({ error: "This conversation wasn't found." }, { status: 404 });

  const [[summary], { data: me }] = await Promise.all([
    summarizeConversations(service, [conversation], userId),
    service.from("profiles").select("display_name, full_name, username").eq("id", userId).maybeSingle(),
  ]);
  if (!summary) return NextResponse.json({ error: "This conversation wasn't found." }, { status: 404 });

  // With several skill swaps in one chat, the AI may help with every running one.
  const running = (await loadTracks(service, userId, summary.person.id).catch(() => [])).filter((track) => track.state === "active" || track.state === "paused");
  const list = (pick: (track: (typeof running)[number]) => string, fallback: string | null) => (running.length ? [...new Set(running.map(pick))].join(", ") : fallback);

  return {
    service,
    conversation,
    state: summary.state,
    partnerId: summary.person.id,
    swap: {
      me: firstName(me?.display_name || me?.full_name || me?.username || "Member"),
      partner: firstName(summary.person.name),
      youTeach: list((track) => track.youTeach, summary.youTeach),
      youLearn: list((track) => track.youLearn, summary.youLearn),
    },
  };
}

export type ExchangeRow = { id: string; question: string; answer: string; created_at: string; shared_message_id: string | null; source?: "inline" | "panel" | null };
export const EXCHANGE_COLUMNS = "id, question, answer, created_at, shared_message_id, source";
export type NoteRow = { id: string; owner_id: string; visibility: "private" | "shared"; content: string; message_count: number; created_at: string };

export const toExchange = (row: ExchangeRow): AiExchange => ({ id: row.id, question: row.question, answer: row.answer, createdAt: row.created_at, sharedMessageId: row.shared_message_id, source: row.source === "panel" ? "panel" : "inline" });
export const toNote = (row: NoteRow, userId: string, partnerName: string, myName: string): AiNote => ({
  id: row.id,
  mine: row.owner_id === userId,
  by: row.owner_id === userId ? myName : partnerName,
  visibility: row.visibility,
  content: row.content,
  messageCount: row.message_count,
  createdAt: row.created_at,
});

/** Posts a message into the chat. AI answers are posted from the person who asked, marked as AI. */
export async function postChatMessage(service: Service, conversationId: string, userId: string, fields: { id?: string; content: string; isAi?: boolean; aiPrompt?: string | null; replyToId?: string | null }) {
  const { data, error } = await service
    .from("chat_messages")
    .insert({
      id: fields.id ?? crypto.randomUUID(),
      conversation_id: conversationId,
      sender_id: userId,
      message_type: "text",
      content: fields.content,
      is_ai: Boolean(fields.isAi),
      ai_prompt: fields.isAi ? (fields.aiPrompt ?? null) : null,
      reply_to_id: fields.replyToId ?? null,
      is_flagged: false,
    })
    .select(MESSAGE_COLUMNS)
    .single();

  if (error) {
    console.error("Unable to post chat message for the AI.", error.message);
    return null;
  }

  const row = data as MessageRow;
  after(async () => {
    await service.from("chat_conversations").update({ last_message_at: row.created_at }).eq("id", conversationId);
  });
  return row;
}

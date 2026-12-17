import { after, NextResponse } from "next/server";
import * as z from "zod";

import { allowAuthRequest } from "@/shared/auth/rate-limit";
import { requireUser } from "@/shared/auth/user-auth";
import { AiError, completeChat } from "@/shared/ai/ai-client";
import { aiChatContext, toNote, type NoteRow } from "@/modules/peer-to-peer/server/ai-chat";
import { chatTranscript, limitsFor, logAiRequest, notesMessages } from "@/shared/ai/ai-server";
import { withHttpMetrics } from "@/lib/http-metrics";

const MIN_MESSAGES = 4;
const bodySchema = z.object({ visibility: z.enum(["private", "shared"]) });

/**
 * Writes study notes from the whole chat in one click. "private" notes are for you,
 * "shared" notes show in both people's AI panel.
 */
async function __httpMetrics_POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const [user, params, raw] = await Promise.all([requireUser(), context.params, request.json().catch(() => null)]);
  if (user instanceof NextResponse) return user;

  const id = z.uuid().safeParse(params.id);
  const body = bodySchema.safeParse(raw);
  if (!id.success || !body.success) return NextResponse.json({ error: "Choose who can see the notes." }, { status: 400 });

  if (!(await allowAuthRequest(`ai-notes:${user.id}`, 2, 60))) {
    return NextResponse.json({ error: "Please wait a moment before making notes again." }, { status: 429 });
  }

  const chat = await aiChatContext(id.data, user.id);
  if (chat instanceof NextResponse) return chat;
  const { service, swap } = chat;
  const { visibility } = body.data;
  const log = { userId: user.id, conversationId: id.data, kind: "notes" as const, visibility };

  const limits = await limitsFor(service, user.id);
  if (!limits.configured || !limits.notesEnabled) {
    after(() => logAiRequest(service, { ...log, status: "disabled" }));
    return NextResponse.json({ error: limits.configured ? "AI notes are turned off right now." : "The AI assistant isn't set up yet." }, { status: 503 });
  }
  if (limits.notesLeft <= 0) {
    after(() => logAiRequest(service, { ...log, status: "limited" }));
    return NextResponse.json({ error: `You've made ${limits.dailyNotes} sets of notes today. More tomorrow.` }, { status: 429 });
  }

  // The whole chat, newest kept first if it's very long.
  const transcript = await chatTranscript(service, id.data, user.id, swap, { maxMessages: 800, maxChars: 40_000 });
  if (transcript.count < MIN_MESSAGES) {
    return NextResponse.json({ error: "There isn't enough in this chat to make notes yet. Chat a little more first." }, { status: 400 });
  }

  let result;
  try {
    result = await completeChat(notesMessages(swap, transcript.text), { maxTokens: 900, temperature: 0.2 });
  } catch (error) {
    const aiError = error instanceof AiError ? error : new AiError(String(error), "The notes couldn't be made this time. Please try again.");
    console.error("AI notes failed.", aiError.message);
    after(() => logAiRequest(service, { ...log, status: "error", error: aiError.message }));
    return NextResponse.json({ error: aiError.userMessage }, { status: aiError.status });
  }

  after(() => logAiRequest(service, { ...log, status: "ok", model: result.model, promptTokens: result.promptTokens, completionTokens: result.completionTokens, latencyMs: result.latencyMs }));

  const { data, error } = await service
    .from("chat_ai_notes")
    .insert({ conversation_id: id.data, owner_id: user.id, visibility, content: result.text.slice(0, 8000), message_count: transcript.count })
    .select("id, owner_id, visibility, content, message_count, created_at")
    .single();

  if (error) {
    console.error("Unable to save AI notes.", error.message);
    return NextResponse.json({ error: "The notes couldn't be saved. Please try again." }, { status: 500 });
  }

  return NextResponse.json({ note: toNote(data as NoteRow, user.id, swap.partner, swap.me), notesLeft: limits.notesLeft - 1 }, { status: 201 });
}

export const POST = withHttpMetrics("POST", "/api/chat/[id]/ai/notes", __httpMetrics_POST);

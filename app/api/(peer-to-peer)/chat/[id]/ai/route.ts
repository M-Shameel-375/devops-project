import { after, NextResponse } from "next/server";
import * as z from "zod";

import { allowAuthRequest } from "@/shared/auth/rate-limit";
import { requireUser } from "@/shared/auth/user-auth";
import { AiError, completeChat } from "@/shared/ai/ai-client";
import { checkAnswer, screenQuestion } from "@/shared/ai/ai-guard";
import { askMessages, chatTranscript, limitsFor, logAiRequest } from "@/shared/ai/ai-server";
import { MAX_AI_QUESTION, stripAiTag, type AiPanelData } from "@/shared/ai/ai";
import { CHAT_STATE_TEXT, MAX_MESSAGE_LENGTH, toChatMessage, type ChatMessage } from "@/shared/chat/chat";
import { aiChatContext, EXCHANGE_COLUMNS, postChatMessage, toExchange, toNote, type ExchangeRow, type NoteRow } from "@/modules/peer-to-peer/server/ai-chat";
import { withHttpMetrics } from "@/lib/http-metrics";

const ASKS_PER_MINUTE = 6;

/** Your private AI questions in this chat, the AI panel conversation, notes, and today's limits. */
async function __httpMetrics_GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const [user, params] = await Promise.all([requireUser(), context.params]);
  if (user instanceof NextResponse) return user;

  const id = z.uuid().safeParse(params.id);
  if (!id.success) return NextResponse.json({ error: "This conversation wasn't found." }, { status: 404 });

  const chat = await aiChatContext(id.data, user.id);
  if (chat instanceof NextResponse) return chat;
  const { service, swap } = chat;

  const mine = () => service.from("chat_ai_messages").select(EXCHANGE_COLUMNS).eq("conversation_id", id.data).eq("owner_id", user.id);
  const [inline, panel, { data: notes }, limits] = await Promise.all([
    mine().eq("source", "inline").order("created_at", { ascending: false }).limit(100),
    mine().eq("source", "panel").order("created_at", { ascending: false }).limit(40),
    service.from("chat_ai_notes").select("id, owner_id, visibility, content, message_count, created_at").eq("conversation_id", id.data).or(`owner_id.eq.${user.id},visibility.eq.shared`).order("created_at", { ascending: false }).limit(10),
    limitsFor(service, user.id),
  ]);

  if (inline.error || panel.error) {
    console.error("Unable to load AI history.", (inline.error ?? panel.error)?.message);
    return NextResponse.json({ error: "The AI assistant isn't available yet. Run the AI database migrations." }, { status: 503 });
  }

  const data: AiPanelData = {
    inline: ((inline.data ?? []) as ExchangeRow[]).reverse().map(toExchange),
    panel: ((panel.data ?? []) as ExchangeRow[]).reverse().map(toExchange),
    notes: ((notes ?? []) as NoteRow[]).map((row) => toNote(row, user.id, swap.partner, swap.me)),
    limits,
  };
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}

const askSchema = z.object({
  // What was typed, with or without the @ai tag.
  question: z.string().trim().min(2, "Write a question after @ai.").max(MAX_AI_QUESTION + 10, `Keep your question under ${MAX_AI_QUESTION} characters.`),
  visibility: z.enum(["private", "shared"]),
  mode: z.enum(["inline", "panel"]).default("inline"),
  // The id the sender's screen already shows for a shared question, so it never appears twice.
  questionId: z.uuid().optional(),
});

/**
 * Asks the AI.
 * - inline + shared: your @ai question and the answer go into the chat for both people.
 * - inline + private: only you see the question and answer, in your chat.
 * - panel: the private AI panel, which works only on what's in the chat.
 */
async function __httpMetrics_POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const [user, params, raw] = await Promise.all([requireUser(), context.params, request.json().catch(() => null)]);
  if (user instanceof NextResponse) return user;

  const id = z.uuid().safeParse(params.id);
  if (!id.success) return NextResponse.json({ error: "This conversation wasn't found." }, { status: 404 });

  const body = askSchema.safeParse(raw);
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "That question isn't valid." }, { status: 400 });

  const typed = body.data.question;
  const question = stripAiTag(typed);
  if (question.length < 2) return NextResponse.json({ error: "Write a question after @ai." }, { status: 400 });

  if (!(await allowAuthRequest(`ai-ask:${user.id}`, ASKS_PER_MINUTE, 60))) {
    return NextResponse.json({ error: "You're asking too quickly. Please wait a moment." }, { status: 429 });
  }

  const chat = await aiChatContext(id.data, user.id);
  if (chat instanceof NextResponse) return chat;
  const { service, swap, state } = chat;
  const mode = body.data.mode;
  // The panel is always private.
  const visibility = mode === "panel" ? "private" : body.data.visibility;
  const log = { userId: user.id, conversationId: id.data, kind: "ask" as const, visibility };
  const skills = [swap.youTeach, swap.youLearn].filter(Boolean) as string[];

  const limits = await limitsFor(service, user.id);
  if (!limits.configured || !limits.assistantEnabled) {
    after(() => logAiRequest(service, { ...log, status: "disabled" }));
    return NextResponse.json({ error: limits.configured ? "The AI assistant is turned off right now." : "The AI assistant isn't set up yet." }, { status: 503 });
  }
  if (limits.asksLeft <= 0) {
    after(() => logAiRequest(service, { ...log, status: "limited" }));
    return NextResponse.json({ error: `You've used all ${limits.dailyAsks} AI questions for today. More tomorrow.` }, { status: 429 });
  }
  if (visibility === "shared" && state !== "open") {
    return NextResponse.json({ error: `${CHAT_STATE_TEXT[state]} Ask with "Only me" instead.` }, { status: 403 });
  }

  // A shared question shows in the chat straight away, like any message, while the AI works.
  let questionMessage: ChatMessage | null = null;
  if (visibility === "shared") {
    const row = await postChatMessage(service, id.data, user.id, { id: body.data.questionId, content: typed.slice(0, MAX_MESSAGE_LENGTH) });
    if (!row) return NextResponse.json({ error: "Your question couldn't be sent. Please try again." }, { status: 500 });
    questionMessage = toChatMessage(row, user.id);
  }

  // Safety checks on our server. A refused question never reaches the AI and costs no quota.
  const screened = screenQuestion(question, skills);
  let answer: string;
  if (!screened.ok) {
    answer = screened.reply;
    after(() => logAiRequest(service, { ...log, status: "refused", error: screened.reason }));
  } else {
    const transcript = await chatTranscript(service, id.data, user.id, swap, mode === "panel" ? { maxMessages: 400, maxChars: 30_000 } : { maxMessages: 40, maxChars: 12_000 });
    try {
      const result = await completeChat(askMessages(swap, transcript.text, question, visibility, mode), { maxTokens: mode === "panel" ? 900 : 500, temperature: 0.3 });
      answer = checkAnswer(result.text, { maxCodeLines: mode === "panel" ? 15 : 12, maxChars: mode === "panel" ? 1800 : 1000, skills });
      after(() => logAiRequest(service, { ...log, status: "ok", model: result.model, promptTokens: result.promptTokens, completionTokens: result.completionTokens, latencyMs: result.latencyMs }));
    } catch (error) {
      const aiError = error instanceof AiError ? error : new AiError(String(error), "The AI couldn't answer this time. Please try again.");
      console.error("AI ask failed.", aiError.message);
      after(() => logAiRequest(service, { ...log, status: "error", error: aiError.message }));
      return NextResponse.json({ error: aiError.userMessage, question: questionMessage }, { status: aiError.status });
    }
  }

  const asksLeft = screened.ok ? limits.asksLeft - 1 : limits.asksLeft;

  if (visibility === "private") {
    const { data, error } = await service.from("chat_ai_messages").insert({ conversation_id: id.data, owner_id: user.id, question, answer, source: mode }).select(EXCHANGE_COLUMNS).single();
    if (error) {
      console.error("Unable to save AI answer.", error.message);
      return NextResponse.json({ error: "The answer couldn't be saved. Please try again." }, { status: 500 });
    }
    return NextResponse.json({ exchange: toExchange(data as ExchangeRow), asksLeft }, { status: 201 });
  }

  const answerRow = await postChatMessage(service, id.data, user.id, { content: answer, isAi: true, aiPrompt: question, replyToId: questionMessage?.id ?? null });
  if (!answerRow) return NextResponse.json({ error: "The answer couldn't be posted. Please try again.", question: questionMessage }, { status: 500 });
  return NextResponse.json({ question: questionMessage, message: toChatMessage(answerRow, user.id), asksLeft }, { status: 201 });
}

export const GET = withHttpMetrics("GET", "/api/chat/[id]/ai", __httpMetrics_GET);
export const POST = withHttpMetrics("POST", "/api/chat/[id]/ai", __httpMetrics_POST);
